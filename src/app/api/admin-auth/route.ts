import { NextRequest, NextResponse } from "next/server";
import { signSession, SESSION_COOKIE_NAME } from "@/lib/security";

const adminRateMap = new Map<string, { count: number; resetAt: number }>();

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const entry = adminRateMap.get(ip);
  if (entry && now < entry.resetAt) {
    if (entry.count >= 5) {
      return NextResponse.json({ error: "Too many login attempts. Try again in a minute." }, { status: 429 });
    }
    entry.count++;
  } else {
    adminRateMap.set(ip, { count: 1, resetAt: now + 60_000 });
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

    const token = signSession({
      userId: "admin",
      email: process.env.ADMIN_EMAIL || "admin@tra.dev",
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
