import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

async function discoverMcpTools(url: string, authType: string, authToken?: string | null) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (authToken && authType === "bearer") {
    headers["Authorization"] = `Bearer ${authToken}`;
  } else if (authToken && authType === "api_key") {
    headers["x-api-key"] = authToken;
  } else if (authToken && authType === "oauth") {
    headers["Authorization"] = `Bearer ${authToken}`;
  }

  // 1. MCP initialize
  const initRes = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "TRA AI", version: "1.0.0" },
      },
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!initRes.ok) {
    throw new Error(`MCP initialize failed (${initRes.status})`);
  }

  // 2. MCP tools/list
  const listRes = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
    signal: AbortSignal.timeout(8000),
  });

  if (!listRes.ok) {
    throw new Error(`MCP tools/list failed (${listRes.status})`);
  }

  const listData = await listRes.json();
  return Array.isArray(listData?.result?.tools) ? listData.result.tools : [];
}

export async function GET() {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("tra_mcp_servers")
    .select("id, name, url, transport, auth_type, status, tools, disabled_tools, last_connected_at, created_at")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ servers: data || [] });
}

export async function POST(req: NextRequest) {
  try {
    const { name, url, transport = "streamable_http", auth_type = "none", auth_token = "" } = await req.json();
    if (!name || !url) {
      return NextResponse.json({ error: "Server name and URL are required." }, { status: 400 });
    }

    let tools: unknown[] = [];
    let status = "connected";
    let errorMsg = "";

    try {
      tools = await discoverMcpTools(url.trim(), auth_type, auth_token || null);
    } catch (err) {
      status = "error";
      errorMsg = err instanceof Error ? err.message : "Failed to connect to MCP server";
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("tra_mcp_servers")
      .insert({
        name: name.trim(),
        url: url.trim(),
        transport,
        auth_type,
        auth_token: auth_token || null,
        status,
        tools,
        last_connected_at: status === "connected" ? new Date().toISOString() : null,
      })
      .select("id, name, url, transport, auth_type, status, tools, disabled_tools, last_connected_at, created_at")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ server: data, warning: errorMsg || undefined });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const { id, action, disabled_tools } = await req.json();
  if (!id) return NextResponse.json({ error: "Missing server id" }, { status: 400 });

  const supabase = getSupabase();

  if (action === "disconnect") {
    await supabase.from("tra_mcp_servers").update({ status: "disconnected" }).eq("id", id);
    return NextResponse.json({ ok: true });
  }

  if (action === "reconnect") {
    const { data: srv } = await supabase.from("tra_mcp_servers").select("*").eq("id", id).single();
    if (!srv) return NextResponse.json({ error: "Not found" }, { status: 404 });
    try {
      const tools = await discoverMcpTools(srv.url, srv.auth_type, srv.auth_token);
      await supabase
        .from("tra_mcp_servers")
        .update({ status: "connected", tools, last_connected_at: new Date().toISOString() })
        .eq("id", id);
      return NextResponse.json({ ok: true });
    } catch (err) {
      await supabase.from("tra_mcp_servers").update({ status: "error" }).eq("id", id);
      return NextResponse.json({ error: err instanceof Error ? err.message : "Reconnect failed" }, { status: 502 });
    }
  }

  if (Array.isArray(disabled_tools)) {
    await supabase.from("tra_mcp_servers").update({ disabled_tools }).eq("id", id);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const supabase = getSupabase();
  await supabase.from("tra_mcp_servers").delete().eq("id", id);
  return NextResponse.json({ ok: true });
}
