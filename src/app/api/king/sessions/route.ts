import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/adminGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const limit = Math.min(Number.parseInt(searchParams.get("limit") || "100", 10) || 100, 300);

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("chat_sessions")
    .select(
      "id, title, model, messages, updated_at, user_id, owner:tra_api_users!chat_sessions_user_id_fkey(email, name)"
    )
    .order("updated_at", { ascending: false })
    .limit(limit);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const sessions = (data || []).map((row: Record<string, unknown>) => {
    const owner = Array.isArray(row.owner) ? row.owner[0] : row.owner;
    const o = (owner || {}) as { email?: string; name?: string };
    const messages = Array.isArray(row.messages) ? row.messages : [];
    return {
      id: row.id,
      title: row.title,
      model: row.model,
      updated_at: row.updated_at,
      message_count: messages.length,
      user_id: row.user_id,
      user_email: o.email || null,
      user_name: o.name || null,
      messages,
    };
  });

  return NextResponse.json({ sessions });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const supabase = getSupabase();
  const { error } = await supabase.from("chat_sessions").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
