import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/adminGuard";
import { inviteState, newInviteCode, type InviteRow } from "@/lib/telegramBots";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Admin invite links for connecting a Telegram bot to a DOPIE account.
 *
 * Admin creates a link here (optionally limited by uses and expiry), copies it
 * and hands it to the customer: "open this, create your account, paste your
 * @BotFather token". Everything after that is the customer's own account.
 */
const BASE_URL = (process.env.TRA_PUBLIC_URL || "https://traa.cc.cd").replace(/\/+$/, "");

function inviteUrl(code: string): string {
  return BASE_URL + "/connect/bot?invite=" + encodeURIComponent(code);
}

function decorate(row: InviteRow) {
  return {
    ...row,
    state: inviteState(row),
    url: inviteUrl(row.code),
  };
}

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("bot_invites")
    .select(
      "id, code, note, created_by, max_uses, uses, expires_at, revoked, created_at, last_used_at, last_used_by"
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  return NextResponse.json({
    ok: true,
    invites: ((data || []) as InviteRow[]).map(decorate),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  let body: { note?: string; max_uses?: number; expires_hours?: number } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const maxUses = Math.min(Math.max(Number(body.max_uses ?? 1) || 1, 1), 100);
  const hours = Math.min(Math.max(Number(body.expires_hours ?? 0) || 0, 0), 24 * 365);
  const note = String(body.note || "").trim().slice(0, 120) || null;
  const expiresAt = hours > 0 ? new Date(Date.now() + hours * 3600_000).toISOString() : null;

  const supabase = getSupabase();
  // A code collision is astronomically unlikely; retry a couple of times.
  for (let attempt = 0; attempt < 4; attempt++) {
    const code = newInviteCode();
    const { data, error } = await supabase
      .from("bot_invites")
      .insert({
        code,
        note,
        created_by: auth.user.userId === "admin" ? null : auth.user.userId,
        max_uses: maxUses,
        uses: 0,
        expires_at: expiresAt,
        revoked: false,
      })
      .select(
        "id, code, note, created_by, max_uses, uses, expires_at, revoked, created_at, last_used_at, last_used_by"
      )
      .single();
    if (data) {
      return NextResponse.json({ ok: true, invite: decorate(data as InviteRow) });
    }
    if ((error as { code?: string } | null)?.code === "23505") continue;
    return NextResponse.json({ ok: false, error: error?.message || "insert failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: false, error: "Could not create invite" }, { status: 500 });
}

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
  if (!id || !["revoke", "restore"].includes(action)) {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("bot_invites")
    .update({ revoked: action === "revoke" })
    .eq("id", id)
    .select(
      "id, code, note, created_by, max_uses, uses, expires_at, revoked, created_at, last_used_at, last_used_by"
    )
    .single();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, invite: decorate(data as InviteRow) });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ ok: false, error: "Missing id" }, { status: 400 });

  const supabase = getSupabase();
  const { error } = await supabase.from("bot_invites").delete().eq("id", id);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
