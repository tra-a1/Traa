import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { token } = await req.json();
    if (!token || typeof token !== "string" || token.trim().length < 10) {
      return NextResponse.json({ error: "Please enter a valid Vercel token." }, { status: 400 });
    }

    const res = await fetch("https://api.vercel.com/v9/projects?limit=20", {
      headers: { Authorization: `Bearer ${token.trim()}` },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return NextResponse.json({ error: "Invalid Vercel token or unauthorized." }, { status: 401 });
    }

    const data = await res.json();
    const projects = Array.isArray(data?.projects)
      ? data.projects.map((p: { id: string; name: string; framework?: string | null }) => ({
          id: p.id,
          name: p.name,
          framework: p.framework || "nextjs",
        }))
      : [];

    return NextResponse.json({ connected: true, projects });
  } catch {
    return NextResponse.json({ error: "Failed to connect to Vercel." }, { status: 502 });
  }
}
