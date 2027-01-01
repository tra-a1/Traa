import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { getSessionUser, type SessionPayload } from "@/lib/security";

export type AdminAuth =
  | { ok: true; user: SessionPayload }
  | { ok: false; response: NextResponse };

/**
 * Single gate for every /api/king/* route.
 *
 * Two ways to be an admin, both re-verified on every request:
 *  1. a normal session whose account row still says role = 'admin' and
 *     is_active = true (role is read from the database, not the cookie, so
 *     demoting someone takes effect immediately);
 *  2. the legacy password-only admin session (userId "admin"), which is
 *     exempt from the tra_api_users lookup in getSessionUser().
 */
export async function requireAdmin(): Promise<AdminAuth> {
  const user = await getSessionUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (user.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden: admin only" }, { status: 403 }),
    };
  }

  const isPasswordAdminSession = user.userId === "admin";
  if (!isPasswordAdminSession) {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("tra_api_users")
      .select("role, is_active")
      .eq("id", user.userId)
      .maybeSingle();
    if (error || !data || data.role !== "admin" || data.is_active === false) {
      return {
        ok: false,
        response: NextResponse.json({ error: "Forbidden: admin only" }, { status: 403 }),
      };
    }
  }

  return { ok: true, user };
}
