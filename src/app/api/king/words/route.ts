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
    .from("khmer_words")
    .select("id, word, created_at")
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ words: data || [] });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { word } = await req.json();
    if (!word || typeof word !== "string" || !word.trim()) {
      return NextResponse.json({ error: "Missing word" }, { status: 400 });
    }
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("khmer_words")
      .insert({ word: word.trim() })
      .select("id, word, created_at")
      .single();
    if (error) {
      const code = (error as { code?: string }).code;
      return NextResponse.json(
        { error: code === "23505" ? "Word already exists." : error.message },
        { status: code === "23505" ? 409 : 500 }
      );
    }
    return NextResponse.json({ word: data });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const supabase = getSupabase();
  const { error } = await supabase.from("khmer_words").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
