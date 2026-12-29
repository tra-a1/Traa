import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { getSessionUser } from "@/lib/security";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const supabase = getSupabase();
  const [sessionsRes, wordsRes] = await Promise.all([
    supabase.from("chat_sessions").select("*").order("updated_at", { ascending: false }),
    supabase.from("khmer_words").select("word").order("created_at", { ascending: false }).limit(50),
  ]);
  return NextResponse.json({
    sessions: sessionsRes.data || [],
    words: (wordsRes.data || []).map((r: { word: string }) => r.word),
  });
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  const supabase = getSupabase();
  await supabase.from("chat_sessions").delete().eq("id", id);
  return NextResponse.json({ ok: true });
}
