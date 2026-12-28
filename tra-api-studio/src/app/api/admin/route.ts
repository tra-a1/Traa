import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { getSessionUser } from "@/lib/security";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Admin access required." }, { status: 403 });
  }

  const supabase = getSupabase();
  const [{ data: users }, { data: keys }, { data: logs }] = await Promise.all([
    supabase.from("tra_api_users").select("id, email, name, role, is_active, created_at").order("created_at", { ascending: false }),
    supabase.from("tra_api_keys").select("id, user_id, name, key_prefix, status, rate_limit_per_min, created_at").order("created_at", { ascending: false }),
    supabase.from("tra_api_logs").select("id, method, endpoint, status_code, latency_ms, created_at").order("created_at", { ascending: false }).limit(50),
  ]);

  return NextResponse.json({ users: users || [], keys: keys || [], logs: logs || [] });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { type, id, status, rate_limit_per_min, is_active } = await req.json();
  const supabase = getSupabase();

  if (type === "key") {
    const updates: Record<string, unknown> = {};
    if (status) updates.status = status;
    if (typeof rate_limit_per_min === "number") updates.rate_limit_per_min = rate_limit_per_min;
    const { error } = await supabase.from("tra_api_keys").update(updates).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (type === "user") {
    const { error } = await supabase.from("tra_api_users").update({ is_active }).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid type" }, { status: 400 });
}
