import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { getSessionUser } from "@/lib/security";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  // user_code is the mixed 8-char public ID ("7k3m9x2p"). It lives in the row, not in the
  // signed cookie, so read it fresh; a missing row is not fatal.
  let userCode: string | null = null;
  if (user.userId !== "admin") {
    try {
      const supabase = getSupabase();
      const { data } = await supabase
        .from("tra_api_users")
        .select("user_code")
        .eq("id", user.userId)
        .maybeSingle();
      userCode = (data as { user_code?: string } | null)?.user_code || null;
    } catch {
      userCode = null;
    }
  }

  return NextResponse.json({ user: { ...user, user_code: userCode } });
}
