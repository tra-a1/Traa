import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/adminGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("dopie_memories")
    .select("id, profile_name, fact, created_at")
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ memories: data || [] });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { profile_name, fact } = await req.json();
    if (!profile_name || typeof profile_name !== "string" || !fact || typeof fact !== "string") {
      return NextResponse.json({ error: "profile_name and fact are required." }, { status: 400 });
    }
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("dopie_memories")
      .insert({ profile_name: profile_name.trim().toLowerCase(), fact: fact.trim() })
      .select("id, profile_name, fact, created_at")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ memory: data });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const profile = searchParams.get("profile");

  const supabase = getSupabase();
  if (id) {
    const { error } = await supabase.from("dopie_memories").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }
  if (profile) {
    const { error } = await supabase
      .from("dopie_memories")
      .delete()
      .eq("profile_name", profile);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Missing id or profile" }, { status: 400 });
}
