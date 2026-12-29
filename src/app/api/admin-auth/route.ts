import { NextRequest, NextResponse } from "next/server";
import { signSession, SESSION_COOKIE_NAME } from "@/lib/security";

export async function POST(req: NextRequest) {
  try {
    const { password } = await req.json();
    const expected = process.env.ADMIN_PASSWORD || "Sopheaktra170129";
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
