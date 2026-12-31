"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plug, Plus, RefreshCw, Trash2, Unplug } from "lucide-react";
import { TraLogo } from "@/components/TraLogo";

interface McpTool {
  name: string;
  description?: string;
}

interface McpServer {
  id: string;
  name: string;
  url: string;
  transport: string;
  auth_type: string;
  status: string;
  tools: McpTool[];
  disabled_tools: string[];
  last_connected_at: string | null;
}

export default function McpServersPage() {
  const [vercelToken, setVercelToken] = useState("");
  const [vercelProjects, setVercelProjects] = useState<{ id: string; name: string; framework: string }[]>([]);
  const [vercelStatus, setVercelStatus] = useState<string>("");
  const [vercelLoading, setVercelLoading] = useState(false);
  const [githubConnected, setGithubConnected] = useState(false);
  const [githubRepos, setGithubRepos] = useState<{ id: number; name: string; visibility: string }[]>([]);
  const [githubStatus, setGithubStatus] = useState<string>("");
  const [githubLoading, setGithubLoading] = useState(false);

  useEffect(() => {
    fetch("/api/github-connect").then((r) => r.json()).then((d) => {
      if (d?.connected) {
        setGithubConnected(true);
        setGithubRepos(d.repos || []);
      }
    }).catch(() => {});
  }, []);

  const handleConnectVercel = async (e: React.FormEvent) => {
    e.preventDefault();
    setVercelLoading(true);
    setVercelStatus("");
    try {
      const res = await fetch("/api/vercel-connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: vercelToken }),
      });
      const d = await res.json();
      if (res.ok && d.connected) {
        setVercelProjects(d.projects || []);
        setVercelStatus("Connected to Vercel!");
        setVercelToken("");
      } else {
        setVercelStatus(d.error || "Failed to connect");
      }
    } catch {
      setVercelStatus("Network error");
    } finally {
      setVercelLoading(false);
    }
  };
  const [servers, setServers] = useState<McpServer[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [transport, setTransport] = useState("streamable_http");
  const [authType, setAuthType] = useState("none");
  const [authToken, setAuthToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");

  async function loadServers() {
    const res = await fetch("/api/mcp-servers");
    if (res.ok) {
      const data = await res.json();
      setServers(data.servers || []);
    }
  }

  useEffect(() => {
    loadServers();
  }, []);

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setNotice("");
    try {
      const res = await fetch("/api/mcp-servers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, url, transport, auth_type: authType, auth_token: authToken }),
      });
      const data = await res.json();
      if (data.warning) setNotice(data.warning);
      setName("");
      setUrl("");
      setAuthToken("");
      setShowForm(false);
      loadServers();
    } finally {
      setLoading(false);
    }
  }

  async function handleAction(id: string, action: "disconnect" | "reconnect") {
    setNotice("");
    const res = await fetch("/api/mcp-servers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    if (!res.ok) {
      const d = await res.json();
      setNotice(d.error || "Action failed");
    }
    loadServers();
  }

  async function toggleTool(server: McpServer, toolName: string) {
    const disabled = new Set(server.disabled_tools || []);
    if (disabled.has(toolName)) disabled.delete(toolName);
    else disabled.add(toolName);

    await fetch("/api/mcp-servers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: server.id, disabled_tools: Array.from(disabled) }),
    });
    loadServers();
  }

  async function handleRemove(id: string) {
    await fetch(`/api/mcp-servers?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    loadServers();
  }

  return (
    <div className="min-h-screen bg-white text-black">
      <header className="border-b border-neutral-200 px-4 py-3.5 md:px-8">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="flex items-center gap-3">
            <TraLogo size={32} />
            <div>
              <h1 className="text-base font-bold tracking-tight">MCP Servers</h1>
              <p className="text-xs text-neutral-500">Connect external Model Context Protocol tools</p>
            </div>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Chat</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 md:px-8">
        <div className="flex items-center justify-between">
          <p className="text-xs text-neutral-500">{servers.length} configured server(s)</p>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-black px-3.5 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add MCP Server</span>
          </button>
        </div>

        {notice && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
            {notice}
          </div>
        )}

        {showForm && (
          <form onSubmit={handleConnect} className="space-y-4 rounded-2xl border border-neutral-200 p-5">
            <h2 className="text-sm font-bold">Connect MCP Server</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-700">Server Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. TRA Cloud AI MCP"
                  className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-700">MCP Server URL</label>
                <input
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://traa.cc.cd/api/mcp"
                  className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-700">Transport Type</label>
                <select
                  value={transport}
                  onChange={(e) => setTransport(e.target.value)}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-black"
                >
                  <option value="streamable_http">Streamable HTTP</option>
                  <option value="sse">SSE</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-700">Authentication Type</label>
                <select
                  value={authType}
                  onChange={(e) => setAuthType(e.target.value)}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-black"
                >
                  <option value="none">None</option>
                  <option value="bearer">Bearer Token</option>
                  <option value="api_key">API Key</option>
                  <option value="oauth">OAuth</option>
                </select>
              </div>
            </div>

            {authType !== "none" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-700">
                  Authentication Credentials
                </label>
                <input
                  type="password"
                  value={authToken}
                  onChange={(e) => setAuthToken(e.target.value)}
                  placeholder="Enter API key or access token"
                  className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-black"
                />
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-black px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-60"
              >
                {loading ? "Connecting..." : "Connect"}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-neutral-200 px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="space-y-4">
          {servers.map((srv) => (
            <div key={srv.id} className="rounded-2xl border border-neutral-200 p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Plug className="h-4 w-4 text-black" />
                    <h3 className="text-sm font-bold">{srv.name}</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        srv.status === "connected"
                          ? "bg-emerald-50 text-emerald-700"
                          : srv.status === "error"
                          ? "bg-red-50 text-red-700"
                          : "bg-neutral-100 text-neutral-600"
                      }`}
                    >
                      {srv.status}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-neutral-500">{srv.url}</p>
                  {srv.last_connected_at && (
                    <p className="mt-0.5 text-[11px] text-neutral-400">
                      Last connected: {new Date(srv.last_connected_at).toLocaleString()}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleAction(srv.id, "reconnect")}
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1 hover:bg-neutral-100"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>{srv.status === "connected" ? "Reconnect" : "Connect"}</span>
                  </button>
                  {srv.status === "connected" && (
                    <button
                      type="button"
                      onClick={() => handleAction(srv.id, "disconnect")}
                      className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1 hover:bg-neutral-100"
                    >
                      <Unplug className="h-3 w-3" />
                      <span>Disconnect</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemove(srv.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>

              {srv.tools && srv.tools.length > 0 && (
                <div className="border-t border-neutral-100 pt-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    Available Tools ({srv.tools.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {srv.tools.map((t) => {
                      const isDisabled = (srv.disabled_tools || []).includes(t.name);
                      return (
                        <button
                          key={t.name}
                          type="button"
                          onClick={() => toggleTool(srv, t.name)}
                          title={t.description || t.name}
                          className={`rounded-lg border px-2.5 py-1 font-mono text-xs transition ${
                            isDisabled
                              ? "border-neutral-200 bg-neutral-50 text-neutral-400 line-through"
                              : "border-black bg-black text-white"
                          }`}
                        >
                          {t.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
        <section className="mt-8 rounded-2xl border border-neutral-200 bg-white p-5">
          <h2 className="text-base font-semibold text-black">Connect Vercel</h2>
          <p className="mt-1 text-xs text-neutral-500">Enter your Vercel Access Token to link and view your Vercel projects.</p>
          <form onSubmit={handleConnectVercel} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              type="password"
              value={vercelToken}
              onChange={(e) => setVercelToken(e.target.value)}
              placeholder="Paste Vercel Access Token..."
              className="flex-1 rounded-xl border border-neutral-300 px-3 py-2 text-sm text-black outline-none focus:border-black"
            />
            <button
              type="submit"
              disabled={vercelLoading || !vercelToken.trim()}
              className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {vercelLoading ? "Connecting..." : "Connect Vercel"}
            </button>
          </form>
          <p className="mt-2 text-xs text-neutral-500">Need a token? <a href="https://vercel.com/account/tokens" target="_blank" rel="noreferrer" className="underline text-black">Get your Vercel Token here →</a></p>
          {vercelStatus && <p className="mt-2 text-xs font-medium text-black">{vercelStatus}</p>}
          {vercelProjects.length > 0 && (
            <div className="mt-3 space-y-1.5">
              {vercelProjects.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl border border-neutral-200 px-3 py-2 text-xs">
                  <span className="font-medium text-black">{p.name}</span>
                  <span className="text-neutral-500">{p.framework}</span>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="mt-6 rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-black">Connect GitHub</h2>
              <p className="mt-1 text-xs text-neutral-500">Connect directly with your GitHub account (OAuth, no token needed).</p>
            </div>
            {githubConnected ? (
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/github-connect", { method: "DELETE" });
                  setGithubConnected(false);
                  setGithubRepos([]);
                }}
                className="rounded-xl border border-neutral-300 px-3 py-1.5 text-xs font-medium text-black hover:bg-neutral-50"
              >
                Disconnect
              </button>
            ) : (
              <a
                href="/api/github-oauth"
                className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
              >
                Connect with GitHub
              </a>
            )}
          </div>
          {githubConnected && githubRepos.length > 0 && (
            <div className="mt-3 space-y-1.5">
              {githubRepos.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-xl border border-neutral-200 px-3 py-2 text-xs">
                  <span className="font-medium text-black">{r.name}</span>
                  <span className="text-neutral-500">{r.visibility}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
