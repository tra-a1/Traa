import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const key = req.cookies.get("dopie_user_gemini_key")?.value;
  return NextResponse.json({ connected: Boolean(key) });
}

export async function POST(req: NextRequest) {
  try {
    const { apiKey } = await req.json();
    if (!apiKey || typeof apiKey !== "string" || apiKey.trim().length < 20) {
      return NextResponse.json({ error: "Please enter a valid Gemini API Key." }, { status: 400 });
    }

    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=5", {
      headers: { "x-goog-api-key": apiKey.trim() },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return NextResponse.json({ error: "Invalid Gemini API Key." }, { status: 401 });
    }

    const response = NextResponse.json({ connected: true });
    response.cookies.set("dopie_user_gemini_key", apiKey.trim(), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Failed to verify Gemini API Key." }, { status: 502 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete("dopie_user_gemini_key");
  return response;
}
