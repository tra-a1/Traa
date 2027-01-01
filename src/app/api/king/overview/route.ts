import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/adminGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type CountQuery = PromiseLike<{ count: number | null; error: unknown }>;

async function countOf(query: CountQuery): Promise<number> {
  const { count } = await query;
  return count ?? 0;
}

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const supabase = getSupabase();

  const [
    users,
    activeUsers,
    admins,
    keys,
    activeKeys,
    sessions,
    memories,
    logs,
    mcpServers,
    khmerWords,
    telegramBots,
  ] = await Promise.all([
    countOf(supabase.from("tra_api_users").select("id", { count: "exact", head: true })),
    countOf(
      supabase
        .from("tra_api_users")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true)
    ),
    countOf(
      supabase
        .from("tra_api_users")
        .select("id", { count: "exact", head: true })
        .eq("role", "admin")
    ),
    countOf(supabase.from("tra_api_keys").select("id", { count: "exact", head: true })),
    countOf(
      supabase
        .from("tra_api_keys")
        .select("id", { count: "exact", head: true })
        .eq("status", "active")
    ),
    countOf(supabase.from("chat_sessions").select("id", { count: "exact", head: true })),
    countOf(supabase.from("dopie_memories").select("id", { count: "exact", head: true })),
    countOf(supabase.from("tra_api_logs").select("id", { count: "exact", head: true })),
    countOf(supabase.from("tra_mcp_servers").select("id", { count: "exact", head: true })),
    countOf(supabase.from("khmer_words").select("id", { count: "exact", head: true })),
    countOf(supabase.from("telegram_bots").select("id", { count: "exact", head: true })),
  ]);

  const { data: recentLogs } = await supabase
    .from("tra_api_logs")
    .select("id, method, endpoint, status_code, latency_ms, created_at, user_id, email")
    .order("created_at", { ascending: false })
    .limit(8);

  return NextResponse.json({
    stats: {
      users,
      activeUsers,
      admins,
      keys,
      activeKeys,
      sessions,
      memories,
      logs,
      mcpServers,
      khmerWords,
      telegramBots,
    },
    recentLogs: recentLogs || [],
  });
}
