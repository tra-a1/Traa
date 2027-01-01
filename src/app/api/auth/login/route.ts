import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { verifyPassword, signSession, SESSION_COOKIE_NAME } from "@/lib/security";
import { createLimiter, clientIp } from "@/lib/rateLimit";
import { normalizeUsername } from "@/lib/accounts";

// 8 attempts per IP per 10 minutes, and 5 failures per account per 10 minutes.
const ipLimiter = createLimiter(8, 10 * 60_000);
const accountLimiter = createLimiter(5, 10 * 60_000);

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  const ipCheck = ipLimiter(ip);
  if (!ipCheck.ok) {
    return NextResponse.json(
      { error: "Too many login attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(ipCheck.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json();
    // `username` is the credential. `email` is still accepted so old clients
    // (and the admin's email address) keep working: an email is mapped to the
    // account that owns it.
    const rawIdentifier = body.username ?? body.email ?? "";
    const identifier = normalizeUsername(rawIdentifier);
    const password = typeof body.password === "string" ? body.password : "";
    if (!identifier || !password) {
      return NextResponse.json({ error: "Username and password are required." }, { status: 400 });
    }

    const accountCheck = accountLimiter(identifier);
    if (!accountCheck.ok) {
      return NextResponse.json(
        { error: "Too many login attempts for this account. Try again later." },
        { status: 429, headers: { "Retry-After": String(accountCheck.retryAfterSeconds) } }
      );
    }

    const supabase = getSupabase();
    const lookup = identifier.includes("@")
      ? supabase
          .from("tra_api_users")
          .select("id, username, user_code, email, name, password_hash, role, is_active")
          .eq("email", identifier)
          .maybeSingle()
      : supabase
          .from("tra_api_users")
          .select("id, username, user_code, email, name, password_hash, role, is_active")
          .eq("username", identifier)
          .maybeSingle();

    const { data: user, error } = await lookup;

    if (error || !user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }

    if (!user.is_active) {
      return NextResponse.json({ error: "Account is disabled by administrator." }, { status: 403 });
    }

    const token = signSession({
      userId: user.id,
      username: user.username || identifier,
      email: user.email || "",
      name: user.name,
      role: user.role,
    });
    const res = NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        user_code: user.user_code,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
