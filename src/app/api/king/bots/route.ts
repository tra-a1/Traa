import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/adminGuard";
import { decryptToken } from "@/lib/telegramBots";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TG = (process.env.TELEGRAM_API_BASE || "https://api.telegram.org").replace(/\/+$/, "") + "/bot";

async function telegram(token: string, method: string, payload: Record<string, unknown> = {}) {
  try {
    const res = await fetch(`${TG}${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12_000),
    });
    return (await res.json()) as { ok?: boolean; description?: string };
  } catch (err) {
    return { ok: false, description: err instanceof Error ? err.message : "Telegram request failed" };
  }
}

/**
 * PATCH /api/king/bots  { id, action: "disconnect" | "activate" }
 *
 * Admin-only bot control. Disconnecting a tenant bot clears its Telegram webhook
 * so it stops answering and marks the row `disconnected`; activating re-installs
 * the webhook the bot needs (`?h=<handle>` + its secret_token).
 */
export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  let body: { id?: string; action?: string } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const id = String(body.id || "").trim();
  const action = String(body.action || "").trim();
  if (!id || !["disconnect", "activate"].includes(action)) {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("telegram_bots")
    .select("id, handle, token_hash, bot_token_enc")
    .eq("id", id)
    .maybeSingle();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  const row = data as
    | { id: string; handle: string; token_hash: string; bot_token_enc: string }
    | null;
  if (!row) return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });

  let token = "";
  try {
    token = decryptToken(row.bot_token_enc);
  } catch {
    return NextResponse.json({ ok: false, error: "Could not read the bot token" }, { status: 500 });
  }

  if (action === "disconnect") {
    // best effort: the row is still marked disconnected even if Telegram is down
    await telegram(token, "deleteWebhook", { drop_pending_updates: false });
    const { error: upErr } = await supabase
      .from("telegram_bots")
      .update({ status: "disconnected" })
      .eq("id", row.id);
    if (upErr) return NextResponse.json({ ok: false, error: upErr.message }, { status: 500 });
    return NextResponse.json({ ok: true, status: "disconnected" });
  }

  const WEBHOOK_BASE = (process.env.TELEGRAM_BOT_BASE_URL || "https://tra-telegram-bot.vercel.app").replace(
    /\/+$/,
    ""
  );
  const webhookUrl = `${WEBHOOK_BASE}/api/webhook?h=${encodeURIComponent(row.handle)}`;
  const hook = await telegram(token, "setWebhook", {
    url: webhookUrl,
    allowed_updates: ["message", "edited_message", "callback_query"],
    secret_token: row.token_hash.slice(0, 48),
    drop_pending_updates: false,
  });
  if (!hook.ok) {
    return NextResponse.json(
      { ok: false, error: hook.description || "Telegram rejected the webhook." },
      { status: 502 }
    );
  }
  const { error: upErr } = await supabase.from("telegram_bots").update({ status: "active" }).eq("id", row.id);
  if (upErr) return NextResponse.json({ ok: false, error: upErr.message }, { status: 500 });
  return NextResponse.json({ ok: true, status: "active" });
}
