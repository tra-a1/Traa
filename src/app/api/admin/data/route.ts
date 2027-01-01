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
    supabase
      .from("chat_sessions")
      .select("id, title, model, messages, updated_at, user_id, owner:tra_api_users!chat_sessions_user_id_fkey(email, name)")
      .order("updated_at", { ascending: false })
      .limit(200),
    supabase.from("khmer_words").select("word").order("created_at", { ascending: false }).limit(50),
  ]);
  const sessions = (sessionsRes.data || []).map((row: Record<string, unknown>) => {
    const owner = Array.isArray(row.owner) ? row.owner[0] : row.owner;
    const o = (owner || {}) as { email?: string; name?: string };
    return {
      id: row.id,
      title: row.title,
      model: row.model,
      messages: row.messages,
      updated_at: row.updated_at,
      user_email: o.email || null,
      user_name: o.name || null,
    };
  });
  return NextResponse.json({
    sessions,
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
