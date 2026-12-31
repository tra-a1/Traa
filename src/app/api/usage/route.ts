import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { getSessionUser } from "@/lib/security";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = getSupabase();
  const { data: logs, error } = await supabase
    .from("tra_api_logs")
    .select("id, method, endpoint, status_code, latency_ms, created_at")
    .eq("user_id", user.userId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const rows = logs || [];
  const total = rows.length;
  const success = rows.filter((r) => r.status_code >= 200 && r.status_code < 400).length;
  const failed = total - success;

  return NextResponse.json({
    stats: { total, success, failed },
    logs: rows,
  });
}
