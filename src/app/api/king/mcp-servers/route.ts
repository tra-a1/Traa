import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/adminGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Read/write management of MCP servers. Creation + tool discovery stay in
// /api/mcp-servers, which owns the SSRF guard (assertSafeUrl/safeFetch).
export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("tra_mcp_servers")
    .select("id, name, url, transport, auth_type, status, tools, disabled_tools, last_connected_at, created_at")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ servers: data || [] });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id, status, disabled_tools } = await req.json();
    if (!id) return NextResponse.json({ error: "Missing server id" }, { status: 400 });

    const update: Record<string, unknown> = {};
    if (status === "connected" || status === "disconnected") update.status = status;
    if (Array.isArray(disabled_tools)) update.disabled_tools = disabled_tools;
    if (!Object.keys(update).length) {
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("tra_mcp_servers")
      .update(update)
      .eq("id", id)
      .select("id, name, status, disabled_tools")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ server: data });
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
  const { error } = await supabase.from("tra_mcp_servers").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
