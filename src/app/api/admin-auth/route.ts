import { NextRequest, NextResponse } from "next/server";
import { signSession, SESSION_COOKIE_NAME } from "@/lib/security";
import { createLimiter, clientIp } from "@/lib/rateLimit";

const adminLimiter = createLimiter(5, 60_000);

export async function POST(req: NextRequest) {
  const limited = adminLimiter(clientIp(req));
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Too many login attempts. Try again in a minute." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSeconds) } }
    );
  }

  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    return NextResponse.json({ error: "ADMIN_PASSWORD is not configured on the server" }, { status: 500 });
  }

  try {
    const { password } = await req.json();
    if (!password || password !== expected) {
      return NextResponse.json({ error: "Invalid admin password" }, { status: 401 });
    }

    const adminEmail = process.env.ADMIN_EMAIL || "admin@tra.dev";
    const token = signSession({
      userId: "admin",
      username: process.env.ADMIN_USERNAME || adminEmail.split("@")[0] || "admin",
      email: adminEmail,
      name: "Admin",
      role: "admin",
    });

    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
