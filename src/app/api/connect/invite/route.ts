import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { findInvite, inviteState, isInviteCode } from "@/lib/telegramBots";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Public check of a bot invite link: GET /api/connect/invite?code=<code>
 *
 * The connect page calls this before showing the "create account / paste your
 * token" form so a revoked, expired or already-used link says so immediately
 * instead of failing after the visitor filled everything in.
 *
 * It reveals nothing beyond "this link works" (no note, no owner, no counts).
 */
export async function GET(req: NextRequest) {
  const code = (req.nextUrl.searchParams.get("code") || "").trim();
  if (!isInviteCode(code)) {
    return NextResponse.json({ ok: false, state: "unknown", error: "Invalid invite code" }, { status: 404 });
  }
  const invite = await findInvite(getSupabase(), code);
  if (!invite) {
    return NextResponse.json({ ok: false, state: "unknown", error: "Invalid invite link" }, { status: 404 });
  }
  const state = inviteState(invite);
  return NextResponse.json({
    ok: state === "active",
    state,
    max_uses: invite.max_uses,
    expires_at: invite.expires_at,
  });
}
