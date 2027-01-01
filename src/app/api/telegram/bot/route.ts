import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { decryptToken, toPublicBot, type TelegramBotRow } from "@/lib/telegramBots";
import { requireAdmin } from "@/lib/adminGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/telegram/bot?handle=<handle>&secret=<WEBHOOK_SECRET>
 *
 * Called by the Telegram webhook (tra-telegram-bot) once per incoming update:
 * it hands over the handle baked into the bot's webhook URL and gets back the
 * decrypted token to answer with, plus the DOPIE account it belongs to.
 *
 * The shared `WEBHOOK_SECRET` is the only credential here — the webhook never
 * sees Supabase — and a wrong/absent secret looks exactly like an unknown
 * handle, so this cannot be used to probe which handles exist.
 *
 * With `?list=1` and an admin session (no secret) it returns the bot list for
 * the King panel instead. Tokens are never returned in that mode.
 */
function authorized(req: NextRequest): boolean {
  const expected = (process.env.WEBHOOK_SECRET || "").trim();
  if (!expected) return false;
  const given = (req.headers.get("x-webhook-secret") || req.nextUrl.searchParams.get("secret") || "").trim();
  if (!given) return false;
  const a = crypto.createHash("sha256").update(given).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

export async function GET(req: NextRequest) {
  const listMode = req.nextUrl.searchParams.get("list") === "1";

  // The webhook may ask for the tenant bot tokens so it can deliver an admin
  // reply from the bot the visitor actually talked to. Same WEBHOOK_SECRET gate.
  const tokenListMode = req.nextUrl.searchParams.get("list_tokens") === "1";
  if (tokenListMode) {
    if (!authorized(req)) {
      return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
    }
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("telegram_bots")
      .select("id, bot_username, label, bot_token_enc, status")
      .eq("status", "active")
      .limit(200);
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    const bots = ((data || []) as { id: string; bot_username: string | null; label: string | null; bot_token_enc: string }[]).map(
      (row) => {
        let token = "";
        try {
          token = decryptToken(row.bot_token_enc);
        } catch {
          token = "";
        }
        return { id: row.id, bot_username: row.bot_username, label: row.label, token };
      }
    );
    return NextResponse.json({ ok: true, bots });
  }

  if (listMode) {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("telegram_bots")
      .select(
        "id, owner_id, handle, token_hash, bot_token_enc, bot_id, bot_username, label, status, created_at, last_seen_at, owner:tra_api_users!telegram_bots_owner_id_fkey(username, user_code, name)"
      )
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    const bots = ((data || []) as (TelegramBotRow & { owner?: unknown })[]).map((row) => {
      const raw = Array.isArray(row.owner) ? row.owner[0] : row.owner;
      const owner = (raw || {}) as { username?: string; user_code?: string; name?: string };
      return {
        ...toPublicBot(row),
        owner_username: owner.username || null,
        owner_user_code: owner.user_code || null,
        owner_name: owner.name || null,
      };
    });
    return NextResponse.json({ ok: true, bots });
  }

  if (!authorized(req)) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  const handle = (req.nextUrl.searchParams.get("handle") || "").trim();
  if (!handle) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  const supabase = getSupabase();
  const { data } = await supabase
    .from("telegram_bots")
    .select(
      "id, owner_id, handle, bot_token_enc, bot_username, label, status, owner:tra_api_users!telegram_bots_owner_id_fkey(username, is_active)"
    )
    .eq("handle", handle)
    .maybeSingle();

  const row = data as (TelegramBotRow & { owner?: unknown }) | null;
  const rawOwner = Array.isArray(row?.owner) ? row?.owner[0] : row?.owner;
  const owner = (rawOwner || {}) as { username?: string; is_active?: boolean };

  if (!row || row.status !== "active" || owner.is_active === false) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  let token = "";
  try {
    token = decryptToken(row.bot_token_enc);
  } catch {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  // Touch last_seen_at best-effort; never block the bot's reply on it.
  void supabase
    .from("telegram_bots")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("id", row.id)
    .then(() => {});

  return NextResponse.json({
    ok: true,
    token,
    owner: owner.username || "",
    bot_username: row.bot_username || "",
    label: row.label || "",
    id: row.id,
  });
}
