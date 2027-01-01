import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { getSessionUser } from "@/lib/security";
import {
  consumeInvite,
  decryptToken,
  encryptToken,
  findInvite,
  inviteState,
  isInviteCode,
  isValidBotToken,
  maskToken,
  newHandle,
  toPublicBot,
  tokenHash,
  type PublicBot,
  type TelegramBotRow,
} from "@/lib/telegramBots";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The shared DOPIE webhook that all tenant bots point at. */
const WEBHOOK_BASE = (process.env.TELEGRAM_BOT_BASE_URL || "https://tra-telegram-bot.vercel.app").replace(/\/+$/, "");
const WEBHOOK_PATH = "/api/webhook";

// Overridable so the connect flow can be exercised against a local stub; the
// production default is Telegram itself.
const TG = (process.env.TELEGRAM_API_BASE || "https://api.telegram.org").replace(/\/+$/, "") + "/bot";

interface BotInfo {
  ok?: boolean;
  result?: { id?: number; username?: string; first_name?: string };
  description?: string;
}

async function telegram(token: string, method: string, payload: Record<string, unknown> = {}): Promise<BotInfo> {
  try {
    const res = await fetch(`${TG}${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12_000),
    });
    return (await res.json()) as BotInfo;
  } catch (err) {
    return { ok: false, description: err instanceof Error ? err.message : "Telegram request failed" };
  }
}

/**
 * GET /api/connect/bot — the bots on my account.
 */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  // Connected bots are admin-only: regular accounts never see bot lists or
  // tokens (admin manages bots from the King panel).
  if (user.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Forbidden: admin only" }, { status: 403 });
  }

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("telegram_bots")
    .select("id, owner_id, handle, token_hash, bot_token_enc, bot_id, bot_username, label, status, created_at, last_seen_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  return NextResponse.json({
    ok: true,
    bots: ((data || []) as TelegramBotRow[]).map((r) => ({
      ...toPublicBot(r),
      bot_token_masked: maskStored(r.bot_token_enc),
    })),
  });
}

/**
 * Cosmetic label for the list: the bot's numeric id (which is public, it is in
 * the t.me link) plus a fixed mask, never any part of the secret.
 */
function maskStored(enc: string): string {
  if (!enc) return "";
  try {
    const token = decryptToken(enc);
    return maskToken(token);
  } catch {
    return "••••••";
  }
}

/**
 * POST /api/connect/bot  { invite, token, label? }
 *
 * The signed-in DOPIE user connects their own Telegram bot:
 *  1. the invite link must still be usable (and is consumed atomically),
 *  2. the token must look like a Telegram bot token and pass getMe,
 *  3. the bot must not already belong to someone else,
 *  4. the token is stored encrypted and Telegram is pointed at the shared
 *     DOPIE webhook with `?h=<handle>` + a per-bot secret_token.
 *
 * No API key is created and no code runs on the customer's side: the webhook
 * answers with DOPIE's shared brain and files everything under this account.
 */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  let body: { invite?: string; token?: string; label?: string } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const code = String(body.invite || "").trim();
  const token = String(body.token || "").trim();
  const label = String(body.label || "").trim().slice(0, 60) || null;

  if (!isInviteCode(code)) {
    return NextResponse.json({ ok: false, error: "Code must be 6 characters." }, { status: 400 });
  }

  const supabase = getSupabase();
  const invite = await findInvite(supabase, code);
  if (!invite) {
    return NextResponse.json({ ok: false, error: "Invalid invite link" }, { status: 404 });
  }
  const state = inviteState(invite);
  if (state !== "active") {
    const messages: Record<string, string> = {
      revoked: "This invite link was revoked.",
      expired: "This invite link has expired.",
      exhausted: "This invite link has already been used.",
    };
    return NextResponse.json({ ok: false, error: messages[state] || "Invite not usable" }, { status: 403 });
  }

  if (!isValidBotToken(token)) {
    return NextResponse.json(
      { ok: false, error: "That does not look like a Telegram bot token (123456:AA...)." },
      { status: 400 }
    );
  }

  const me = await telegram(token, "getMe");
  if (!me.ok || !me.result) {
    return NextResponse.json(
      { ok: false, error: me.description || "Telegram rejected that bot token." },
      { status: 400 }
    );
  }
  const username = String(me.result.username || "").trim();
  const botId = me.result.id ? String(me.result.id) : token.split(":")[0] || null;
  if (username.toLowerCase() === "traaichatbot") {
    return NextResponse.json({ ok: false, error: "That bot is reserved." }, { status: 400 });
  }

  // One bot token = one owner. Look it up by hash without decrypting anything.
  const hash = tokenHash(token);
  const { data: existing } = await supabase
    .from("telegram_bots")
    .select("id, owner_id")
    .eq("token_hash", hash)
    .maybeSingle();
  if (existing && (existing as { owner_id?: string | null }).owner_id !== user.userId) {
    return NextResponse.json(
      { ok: false, error: "That bot is already connected to another account." },
      { status: 409 }
    );
  }

  const handle = newHandle();
  const secretToken = hash.slice(0, 48);
  const webhookUrl = `${WEBHOOK_BASE}${WEBHOOK_PATH}?h=${encodeURIComponent(handle)}`;

  const hook = await telegram(token, "setWebhook", {
    url: webhookUrl,
    allowed_updates: ["message", "edited_message", "callback_query"],
    secret_token: secretToken,
    drop_pending_updates: false,
  });
  if (!hook.ok) {
    return NextResponse.json(
      { ok: false, error: hook.description || "Telegram rejected the webhook." },
      { status: 502 }
    );
  }

  // Consume the invite last-but-before-write only after Telegram accepted the
  // webhook, so a failed setup never burns the customer's link.
  const consumed = await consumeInvite(supabase, invite, user.userId);
  if (!consumed) {
    return NextResponse.json({ ok: false, error: "This invite link was just used. Ask admin for a new one." }, { status: 409 });
  }

  let encrypted = "";
  try {
    encrypted = encryptToken(token);
  } catch {
    return NextResponse.json({ ok: false, error: "Server is not configured to store bot tokens." }, { status: 500 });
  }

  const row = {
    owner_id: user.userId,
    handle,
    token_hash: hash,
    bot_token_enc: encrypted,
    bot_id: botId,
    bot_username: username || null,
    label: label || username || null,
    status: "active",
  };

  const { data: saved, error } = await supabase
    .from("telegram_bots")
    .upsert(row, { onConflict: "token_hash" })
    .select("id, owner_id, handle, token_hash, bot_token_enc, bot_id, bot_username, label, status, created_at, last_seen_at")
    .single();

  if (error || !saved) {
    return NextResponse.json({ ok: false, error: error?.message || "Could not save the bot." }, { status: 500 });
  }

  const bot = toPublicBot(saved as TelegramBotRow);
  return NextResponse.json({
    ok: true,
    bot: { ...bot, token_masked: maskToken(token) },
    webhook: webhookUrl,
    open: username ? "https://t.me/" + username : null,
  });
}

/**
 * DELETE /api/connect/bot?handle=<handle>
 *
 * Disconnect a bot: Telegram gets deleteWebhook and the row is marked
 * disconnected (kept for history, no longer answered).
 */
export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  // Disconnecting a bot is admin-only (King panel → Telegram Bots).
  if (user.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Forbidden: admin only" }, { status: 403 });
  }

  const handle = (req.nextUrl.searchParams.get("handle") || "").trim();
  if (!handle) return NextResponse.json({ ok: false, error: "Missing handle" }, { status: 400 });

  const supabase = getSupabase();
  const { data } = await supabase
    .from("telegram_bots")
    .select("id, owner_id, bot_token_enc")
    .eq("handle", handle)
    .maybeSingle();
  const row = data as { id: string; owner_id: string | null; bot_token_enc: string } | null;
  if (!row) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  try {
    const token = decryptToken(row.bot_token_enc);
    await telegram(token, "deleteWebhook", { drop_pending_updates: false });
  } catch {
    // best effort — the row still gets disconnected below
  }

  const { error } = await supabase.from("telegram_bots").update({ status: "disconnected" }).eq("id", row.id);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
