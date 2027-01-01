import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/adminGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PAGE_SIZE = 100;

export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const page = Math.max(0, Number.parseInt(searchParams.get("page") || "0", 10) || 0);
  const statusFilter = searchParams.get("status") || "";
  const from = page * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const supabase = getSupabase();
  let query = supabase
    .from("tra_api_logs")
    .select(
      "id, method, endpoint, status_code, latency_ms, created_at, key_id, user_id, owner:tra_api_users!tra_api_logs_user_id_fkey(email, name)",
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  if (statusFilter === "ok") query = query.gte("status_code", 200).lt("status_code", 400);
  if (statusFilter === "error") query = query.gte("status_code", 400);

  const { data, error, count } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const logs = (data || []).map((row: Record<string, unknown>) => {
    const owner = Array.isArray(row.owner) ? row.owner[0] : row.owner;
    const o = (owner || {}) as { email?: string; name?: string };
    return {
      id: row.id,
      method: row.method,
      endpoint: row.endpoint,
      status_code: row.status_code,
      latency_ms: row.latency_ms,
      created_at: row.created_at,
      key_id: row.key_id,
      user_id: row.user_id,
      user_email: o.email || null,
    };
  });

  return NextResponse.json({
    logs,
    total: count ?? 0,
    page,
    pageSize: PAGE_SIZE,
    hasMore: (count ?? 0) > to + 1,
  });
}

export async function DELETE() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const supabase = getSupabase();
  // Delete everything older than 30 days rather than wiping the audit trail.
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const { error } = await supabase.from("tra_api_logs").delete().lt("created_at", cutoff);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
