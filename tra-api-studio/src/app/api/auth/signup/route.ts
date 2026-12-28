import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { hashPassword, signSession, SESSION_COOKIE_NAME } from "@/lib/security";

export async function POST(req: NextRequest) {
  try {
    const { email, name, password } = await req.json();
    if (!email || !name || !password || password.length < 6) {
      return NextResponse.json(
        { error: "Valid name, email, and password (min 6 chars) are required." },
        { status: 400 }
      );
    }

    const supabase = getSupabase();
    const role = email.toLowerCase() === (process.env.ADMIN_EMAIL || "").toLowerCase() ? "admin" : "user";
    const password_hash = hashPassword(password);

    const { data, error } = await supabase
      .from("tra_api_users")
      .insert({ email: email.toLowerCase().trim(), name: name.trim(), password_hash, role })
      .select("id, email, name, role")
      .single();

    if (error) {
      return NextResponse.json({ error: "Email already registered or database error." }, { status: 409 });
    }

    const token = signSession({ userId: data.id, email: data.email, name: data.name, role: data.role });
    const res = NextResponse.json({ user: data });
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
