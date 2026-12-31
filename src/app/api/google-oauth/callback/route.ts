import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { signSession, SESSION_COOKIE_NAME } from "@/lib/security";

export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get("code");
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!code || !clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/settings?google_error=oauth_failed`);
  }

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: `${origin}/api/google-oauth/callback`,
      grant_type: "authorization_code",
    }),
  });

  const tokenData = await tokenRes.json().catch(() => null);
  if (!tokenData?.access_token) {
    return NextResponse.redirect(`${origin}/settings?google_error=token_failed`);
  }

  const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const profile = await userRes.json().catch(() => null);
  if (!profile?.email) {
    return NextResponse.redirect(`${origin}/settings?google_error=profile_failed`);
  }

  const supabase = getSupabase();
  const { data: existing } = await supabase
    .from("tra_users")
    .select("id, email, name, role")
    .eq("email", profile.email)
    .maybeSingle();

  let userId = existing?.id;
  let role = existing?.role || "user";
  const name = existing?.name || profile.name || profile.email.split("@")[0];

  if (!userId) {
    const { data: created } = await supabase
      .from("tra_users")
      .insert({
        email: profile.email,
        name,
        password_hash: "google_oauth",
        role: "user",
      })
      .select("id, role")
      .single();
    userId = created?.id || profile.email;
    role = created?.role || "user";
  }

  const token = signSession({ userId, email: profile.email, name, role });
  const res = NextResponse.redirect(`${origin}/settings?google=connected`);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
