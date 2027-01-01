import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/adminGuard";
import {
  MAX_MESSAGE_LEN,
  normalizeStatus,
  sendTelegramReply,
  telegramTarget,
  type RequestRow,
} from "@/lib/requests";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Admin side of the public request form.
 *
 * GET   /api/king/requests            list + counts, newest first
 * PATCH /api/king/requests            { id, status } mark read/closed
 * POST  /api/king/requests            { id, reply } write the answer and send it
 *                                     to the visitor through the Telegram bot
 * DELETE /api/king/requests?id=...    remove a request
 */
export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("bot_requests")
    .select(
      "id, kind, topic, name, contact, telegram, message, status, reply, replied_at, replied_by, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  const rows = (data || []) as RequestRow[];
  const counts: Record<string, number> = {};
  for (const r of rows) counts[r.status] = (counts[r.status] || 0) + 1;

  return NextResponse.json({ ok: true, requests: rows, counts, total: rows.length });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  let body: { id?: string; status?: string } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const id = String(body.id || "").trim();
  const status = normalizeStatus(body.status);
  if (!id) return NextResponse.json({ ok: false, error: "Missing id" }, { status: 400 });

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("bot_requests")
    .update({ status })
    .eq("id", id)
    .select(
      "id, kind, topic, name, contact, telegram, message, status, reply, replied_at, replied_by, created_at"
    )
    .single();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, request: data });
}

/**
 * Write the answer. The reply is stored on the row first (so admin never loses
 * what they typed), then delivered through the Telegram bot webhook.
 */
export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  let body: { id?: string; reply?: string; status?: string } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const id = String(body.id || "").trim();
  const reply = String(body.reply || "").trim();
  if (!id) return NextResponse.json({ ok: false, error: "Missing id" }, { status: 400 });
  if (!reply) return NextResponse.json({ ok: false, error: "Reply is empty." }, { status: 400 });
  if (reply.length > MAX_MESSAGE_LEN) {
    return NextResponse.json(
      { ok: false, error: `Reply is too long (max ${MAX_MESSAGE_LEN} characters).` },
      { status: 400 }
    );
  }

  const supabase = getSupabase();

  const { data: existing, error: readError } = await supabase
    .from("bot_requests")
    .select(
      "id, kind, topic, name, contact, telegram, message, status, reply, replied_at, replied_by, created_at"
    )
    .eq("id", id)
    .maybeSingle();
  if (readError) return NextResponse.json({ ok: false, error: readError.message }, { status: 500 });
  if (!existing) return NextResponse.json({ ok: false, error: "Request not found" }, { status: 404 });

  const row = existing as RequestRow;
  const secret = (process.env.WEBHOOK_SECRET || "").trim();
  const base = (
    process.env.TELEGRAM_BOT_BASE_URL || "https://tra-telegram-bot.vercel.app"
  ).replace(/\/+$/, "");

  const target = telegramTarget(row.telegram);
  let delivered: { ok: boolean; sent: number; error?: string } = {
    ok: false,
    sent: 0,
    error: "This request has no Telegram id or @username, so there is nobody to send to.",
  };

  if (target && secret) {
    const text =
      "📩 ការឆ្លើយតបពី admin (ពាក្យសុំ #" +
      row.id.slice(0, 8) +
      ")\n\n" +
      reply;
    delivered = await sendTelegramReply(base, secret, {
      telegram: target,
      text,
      requestId: row.id,
    });
  } else if (target && !secret) {
    delivered = {
      ok: false,
      sent: 0,
      error: "WEBHOOK_SECRET is not configured, so the bot cannot be reached.",
    };
  }

  const status = delivered.ok ? "replied" : normalizeStatus(body.status || row.status || "new");
  const { data: updated, error: updateError } = await supabase
    .from("bot_requests")
    .update({
      reply,
      replied_at: new Date().toISOString(),
      replied_by: auth.user.username || null,
      status,
    })
    .eq("id", id)
    .select(
      "id, kind, topic, name, contact, telegram, message, status, reply, replied_at, replied_by, created_at"
    )
    .single();
  if (updateError) return NextResponse.json({ ok: false, error: updateError.message }, { status: 500 });

  return NextResponse.json({
    ok: true,
    delivered,
    request: updated,
  });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ ok: false, error: "Missing id" }, { status: 400 });

  const supabase = getSupabase();
  const { error } = await supabase.from("bot_requests").delete().eq("id", id);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
