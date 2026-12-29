import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const profileName = searchParams.get("profile") || "Guest";
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("dopie_memories")
    .select("id, fact, created_at")
    .eq("profile_name", profileName)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ memories: data || [] });
}

export async function POST(req: NextRequest) {
  try {
    const { profileName = "Guest", fact } = await req.json();
    if (!fact || typeof fact !== "string") {
      return NextResponse.json({ error: "Missing fact" }, { status: 400 });
    }
    const supabase = getSupabase();
    const { error } = await supabase
      .from("dopie_memories")
      .insert({ profile_name: profileName, fact: fact.trim() });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
