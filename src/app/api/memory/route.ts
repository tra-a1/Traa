import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { getSessionUser } from "@/lib/security";

/**
 * Memories are keyed by username now. Rows written before the switch used the
 * email address, so read both keys until the old rows are migrated.
 */
function profileKey(user: { username?: string; email?: string }): string {
  return (user.username || user.email || "").toLowerCase();
}

function profileKeys(user: { username?: string; email?: string }): string[] {
  const keys = [profileKey(user)];
  if (user.email) keys.push(user.email.toLowerCase());
  return Array.from(new Set(keys.filter(Boolean)));
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("dopie_memories")
    .select("id, fact, created_at")
    .in("profile_name", profileKeys(user))
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ memories: data || [] });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { fact } = await req.json();
    if (!fact || typeof fact !== "string") {
      return NextResponse.json({ error: "Missing fact" }, { status: 400 });
    }
    const supabase = getSupabase();
    const { error } = await supabase
      .from("dopie_memories")
      .insert({ profile_name: profileKey(user), fact: fact.trim() });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
