import { NextRequest, NextResponse } from "next/server";
import dns from "node:dns/promises";
import net from "node:net";
import { getSupabase } from "@/lib/supabase";
import { getSessionUser } from "@/lib/security";

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const norm = ip.toLowerCase();
    if (norm === "::1" || norm === "::") return true;
    if (norm.startsWith("fc") || norm.startsWith("fd")) return true;
    if (norm.startsWith("fe80:")) return true;
    if (norm.startsWith("::ffff:")) {
      return isPrivateIp(norm.slice(7));
    }
    return false;
  }
  return true;
}

async function assertSafeUrl(rawUrl: string): Promise<URL> {
  const u = new URL(rawUrl);
  if (u.protocol !== "https:" && u.protocol !== "http:") {
    throw new Error("Only http/https URLs are allowed");
  }
  const host = u.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) {
    throw new Error("Blocked local hostname");
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error("Blocked private IP address");
    return u;
  }
  const records = await dns.lookup(host, { all: true });
  if (!records.length) throw new Error("DNS resolution failed");
  for (const r of records) {
    if (isPrivateIp(r.address)) {
      throw new Error("Blocked private IP from DNS");
    }
  }
  return u;
}

async function safeFetch(url: string, init: RequestInit, maxRedirects = 3): Promise<Response> {
  let currentUrl = url;
  for (let i = 0; i <= maxRedirects; i++) {
    await assertSafeUrl(currentUrl);
    const res = await fetch(currentUrl, { ...init, redirect: "manual" });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) throw new Error("Redirect without Location header");
      currentUrl = new URL(loc, currentUrl).toString();
      continue;
    }
    return res;
  }
  throw new Error("Too many redirects");
}

async function discoverMcpTools(url: string, authType: string, authToken?: string | null) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (authToken && (authType === "bearer" || authType === "oauth")) {
    headers["Authorization"] = `Bearer ${authToken}`;
  } else if (authToken && authType === "api_key") {
    headers["x-api-key"] = authToken;
  }

  const initRes = await safeFetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "DOPIE", version: "1.0.0" },
      },
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!initRes.ok) throw new Error(`MCP initialize failed (${initRes.status})`);

  const listRes = await safeFetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
    signal: AbortSignal.timeout(8000),
  });

  if (!listRes.ok) throw new Error(`MCP tools/list failed (${listRes.status})`);

  const listData = await listRes.json();
  return Array.isArray(listData?.result?.tools) ? listData.result.tools : [];
}

async function requireAdmin() {
  const user = await getSessionUser();
  if (!user) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  if (user.role !== "admin") return { error: NextResponse.json({ error: "Forbidden: admin only" }, { status: 403 }) };
  return { user };
}

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("tra_mcp_servers")
    .select("id, name, url, transport, auth_type, status, tools, disabled_tools, last_connected_at, created_at")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ servers: data || [] });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const { name, url, transport = "streamable_http", auth_type = "none", auth_token = "" } = await req.json();
    if (!name || !url) {
      return NextResponse.json({ error: "Server name and URL are required." }, { status: 400 });
    }
    await assertSafeUrl(url.trim());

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
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Invalid request" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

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
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const supabase = getSupabase();
  await supabase.from("tra_mcp_servers").delete().eq("id", id);
  return NextResponse.json({ ok: true });
}
