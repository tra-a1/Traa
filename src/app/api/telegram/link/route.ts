import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { hashApiKey } from "@/lib/security";
import { resolveTenantBot } from "@/lib/telegramTenant";
import { secretMatches } from "@/lib/requests";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Called by the Telegram bot (Bearer TRA_API_KEY) with the identity of whoever
 * just messaged it. Admin needs to see both halves of a person at once:
 *
 *   DOPIE account  username / D-0007   <->   Telegram id / @username
 *
 * `telegram_links` is keyed by telegram_id: one Telegram account maps to one
 * DOPIE account (the most recent link wins). The link is never trusted as a
 * login credential — it is display data for the King panel only.
 */
export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization") || "";
  const rawKey = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!rawKey) {
    return NextResponse.json({ ok: false, error: "Missing Bearer API key" }, { status: 401 });
  }

  const supabase = getSupabase();
  const { data: key } = await supabase
    .from("tra_api_keys")
    .select("id, status, owner:tra_api_users!tra_api_keys_user_id_fkey(is_active)")
    .eq("key_hash", hashApiKey(rawKey))
    .maybeSingle();

  const owner = (key as { owner?: { is_active?: boolean } | { is_active?: boolean }[] } | null)?.owner;
  const ownerRow = Array.isArray(owner) ? owner[0] : owner;
  if (!key || key.status !== "active" || ownerRow?.is_active === false) {
    return NextResponse.json({ ok: false, error: "Invalid API key" }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      telegram_id?: string;
      username?: string;
      name?: string;
      chat_id?: string;
      chat_type?: string;
      dopie_username?: string;
    };

    const telegramId = String(body.telegram_id || "").trim();
    if (!/^\d{3,20}$/.test(telegramId)) {
      return NextResponse.json({ ok: false, error: "Invalid telegram_id" }, { status: 400 });
    }

    // Tenant bot: whoever talks to THAT bot belongs to its owner. The webhook
    // marks the call with X-Tra-Bot, so no lookup by username is needed and a
    // customer chatting with their own bot shows up on their own account.
    const tenant = await resolveTenantBot(req);
    if (tenant?.ownerId) {
      const { data: ownerRow } = await supabase
        .from("tra_api_users")
        .select("username")
        .eq("id", tenant.ownerId)
        .maybeSingle();
      const ownerUsername = (ownerRow as { username?: string } | null)?.username || null;
      const { error: tenantErr } = await supabase.from("telegram_links").upsert(
        {
          telegram_id: telegramId,
          telegram_username: String(body.username || "").trim().replace(/^@/, "") || null,
          telegram_name: String(body.name || "").trim() || null,
          dopie_username: ownerUsername,
          chat_id: String(body.chat_id || "") || null,
          chat_type: String(body.chat_type || "") || null,
          last_seen_at: new Date().toISOString(),
        },
        { onConflict: "telegram_id" }
      );
      if (tenantErr) {
        return NextResponse.json({ ok: false, error: tenantErr.message }, { status: 500 });
      }
      return NextResponse.json({ ok: true, dopie_username: ownerUsername, bot: tenant.botUsername || null });
    }

    const requested = (body.dopie_username || "").trim().toLowerCase();
    let dopieUsername: string | null = null;

    if (requested) {
      // Explicit link: the account must exist. Never auto-link by username —
      // anyone could claim someone else's account in a chat.
      //
      // Accept three spellings, all unambiguous: username, the 8-char ID
      // (7k3m9x2p) or a legacy D-0001 code. An ID only maps when it is unique
      // (user_code is UNIQUE), so this cannot be abused to link someone else.
      const { data: byUsername } = await supabase
        .from("tra_api_users")
        .select("username")
        .eq("username", requested)
        .maybeSingle();
      let account = byUsername as { username: string } | null;

      if (!account) {
        const { data: byCode } = await supabase
          .from("tra_api_users")
          .select("username")
          .eq("user_code", requested)
          .maybeSingle();
        account = byCode as { username: string } | null;
      }
      if (!account) {
        return NextResponse.json(
          { ok: false, error: "No DOPIE account with that username or ID" },
          { status: 404 }
        );
      }
      dopieUsername = account.username;
    } else {
      const { data: existing } = await supabase
        .from("telegram_links")
        .select("dopie_username")
        .eq("telegram_id", telegramId)
        .maybeSingle();
      dopieUsername = (existing as { dopie_username?: string } | null)?.dopie_username || null;
    }

    const { error } = await supabase.from("telegram_links").upsert(
      {
        telegram_id: telegramId,
        telegram_username: String(body.username || "").trim().replace(/^@/, "") || null,
        telegram_name: String(body.name || "").trim() || null,
        dopie_username: dopieUsername,
        chat_id: String(body.chat_id || "") || null,
        chat_type: String(body.chat_type || "") || null,
        last_seen_at: new Date().toISOString(),
      },
      { onConflict: "telegram_id" }
    );
    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, dopie_username: dopieUsername });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
}

/**
 * GET /api/telegram/link?username=<tg username>&secret=<WEBHOOK_SECRET>
 *
 * Used by the Telegram webhook to resolve "@somebody" (a visitor who typed a
 * Telegram username on the public request form) to the numeric chat id the bot
 * should message. Secret-gated: without it this answers 404.
 */
export async function GET(req: NextRequest) {
  const expected = (process.env.WEBHOOK_SECRET || "").trim();
  const given = (
    req.headers.get("x-webhook-secret") || req.nextUrl.searchParams.get("secret") || ""
  ).trim();
  if (!expected || !secretMatches(given, expected)) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  const username = (req.nextUrl.searchParams.get("username") || "").replace(/^@/, "").trim();
  if (!username) {
    return NextResponse.json({ ok: false, error: "Missing username" }, { status: 400 });
  }

  const supabase = getSupabase();
  const { data } = await supabase
    .from("telegram_links")
    .select("telegram_id, chat_id, telegram_username")
    .ilike("telegram_username", username)
    .order("last_seen_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const row = data as { telegram_id?: string; chat_id?: string } | null;
  if (!row) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({
    ok: true,
    telegram_id: row.telegram_id || null,
    chat_id: row.chat_id || row.telegram_id || null,
  });
}
