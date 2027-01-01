"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, Key, LogOut, Plus, RefreshCw, ShieldAlert } from "lucide-react";

interface ApiKeyRow {
  id: string;
  name: string;
  key_prefix: string;
  status: string;
  rate_limit_per_min: number;
  created_at: string;
}

interface LogRow {
  id: string;
  method: string;
  endpoint: string;
  status_code: number;
  latency_ms: number;
  created_at: string;
}

interface BotRow {
  id: string;
  handle: string;
  bot_username: string | null;
  label: string | null;
  status: string;
  bot_token_masked?: string;
  created_at: string;
  last_seen_at: string | null;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<{
    name: string;
    username: string;
    user_code: string | null;
    email: string;
    role: string;
  } | null>(null);
  const [keys, setKeys] = useState<ApiKeyRow[]>([]);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [stats, setStats] = useState({ total: 0, success: 0, failed: 0 });
  const [newKeyName, setNewKeyName] = useState("");
  const [bots, setBots] = useState<BotRow[]>([]);
  const [createdSecret, setCreatedSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function loadAll() {
    const meRes = await fetch("/api/auth/me");
    if (!meRes.ok) {
      router.push("/login?next=/apikey/dashboard");
      return;
    }
    const meData = await meRes.json();
    setUser(meData.user);

    const [keysRes, usageRes, botsRes] = await Promise.all([
      fetch("/api/keys"),
      fetch("/api/usage"),
      fetch("/api/connect/bot"),
    ]);
    if (botsRes.ok) {
      const bd = await botsRes.json();
      setBots(bd.bots || []);
    }
    if (keysRes.ok) {
      const kd = await keysRes.json();
      setKeys(kd.keys || []);
    }
    if (usageRes.ok) {
      const ud = await usageRes.json();
      setStats(ud.stats || { total: 0, success: 0, failed: 0 });
      setLogs(ud.logs || []);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreateKey(e: React.FormEvent) {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    const res = await fetch("/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newKeyName.trim() }),
    });
    const data = await res.json();
    if (res.ok) {
      setCreatedSecret(data.rawKey);
      setNewKeyName("");
      loadAll();
    }
  }

  async function handleKeyAction(id: string, action: "revoke" | "regenerate") {
    const res = await fetch("/api/keys", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    const data = await res.json();
    if (res.ok) {
      if (data.rawKey) setCreatedSecret(data.rawKey);
      loadAll();
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/apikey");
  }

  async function disconnectBot(handle: string) {
    if (!window.confirm("ផ្តាច់ bot នេះ? វានឹងឈប់ឆ្លើយតប។")) return;
    const res = await fetch("/api/connect/bot?handle=" + encodeURIComponent(handle), {
      method: "DELETE",
    });
    if (res.ok) {
      setBots((prev) => prev.map((b) => (b.handle === handle ? { ...b, status: "disconnected" } : b)));
    }
  }

  const successRate = stats.total > 0 ? Math.round((stats.success / stats.total) * 100) : 100;

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <header className="border-b border-neutral-200 px-4 py-3.5 md:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#D97757] text-sm font-bold text-white">
              T
            </span>
            <span className="text-base font-bold">TRA API Studio</span>
          </div>
          <nav className="flex flex-wrap items-center gap-4 text-sm font-medium text-neutral-600">
            <Link href="/" className="rounded-lg bg-black px-2.5 py-1 text-xs font-medium text-white hover:bg-neutral-800">Back to DOPIE</Link>
            <Link href="/apikey/dashboard" className="text-[#D97757]">Dashboard</Link>
            <Link href="/apikey/playground" className="hover:text-black">Playground</Link>
            <Link href="/apikey/docs" className="hover:text-black">Docs</Link>
            <Link href="/login?next=/apikey/dashboard" className="hover:text-black">Switch account</Link>
            {user?.role === "admin" && (
              <Link href="/admin" className="hover:text-black">Admin</Link>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1 text-xs text-neutral-700 hover:bg-neutral-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 md:px-8">
        <div>
          <h1 className="text-xl font-bold">Welcome, {user?.name || "Developer"}</h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-neutral-500">
            <span className="font-mono">@{user?.username || "—"}</span>
            {user?.user_code && (
              <span className="rounded-full bg-neutral-100 px-2 py-0.5 font-mono font-semibold text-neutral-700">
                ID: {user.user_code}
              </span>
            )}
            {user?.email && <span className="text-neutral-400">{user.email}</span>}
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-neutral-200 p-4">
            <p className="text-xs text-neutral-500">Total API Requests</p>
            <p className="mt-1 text-2xl font-bold">{stats.total}</p>
          </div>
          <div className="rounded-2xl border border-neutral-200 p-4">
            <p className="text-xs text-neutral-500">Successful Requests</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">{stats.success}</p>
          </div>
          <div className="rounded-2xl border border-neutral-200 p-4">
            <p className="text-xs text-neutral-500">Failed Requests</p>
            <p className="mt-1 text-2xl font-bold text-red-600">{stats.failed}</p>
          </div>
        </div>

        {/* Usage Bar */}
        <div className="rounded-2xl border border-neutral-200 p-4">
          <div className="mb-2 flex items-center justify-between text-xs font-medium">
            <span>Success Rate</span>
            <span>{successRate}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-100">
            <div className="h-full bg-[#D97757]" style={{ width: `${successRate}%` }} />
          </div>
        </div>

        {/* Secret Key One-Time Banner */}
        {createdSecret && (
          <div className="rounded-2xl border border-[#D97757] bg-[#D97757]/5 p-4">
            <p className="text-xs font-bold text-[#D97757]">
              Save your secret key now — it will never be shown again:
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 border border-neutral-200">
              <code className="break-all text-xs font-mono text-black">{createdSecret}</code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(createdSecret);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#D97757] px-3 py-1.5 text-xs font-medium text-white"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>
        )}

        {/* API Key Management */}
        <section className="rounded-2xl border border-neutral-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <Key className="h-4 w-4 text-[#D97757]" />
              <span>API Keys</span>
            </h2>
            <form onSubmit={handleCreateKey} className="flex items-center gap-2">
              <input
                type="text"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="Key name (e.g. Android App)"
                className="rounded-xl border border-neutral-200 px-3 py-1.5 text-xs outline-none focus:border-[#D97757]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-[#D97757] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#c56647]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Generate</span>
              </button>
            </form>
          </div>

          <div className="divide-y divide-neutral-200">
            {keys.map((k) => (
              <div key={k.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                <div>
                  <p className="font-semibold text-black">{k.name}</p>
                  <p className="font-mono text-neutral-500">{k.key_prefix}</p>
                  <p className="text-[11px] text-neutral-400">
                    Created {new Date(k.created_at).toLocaleDateString()} · Limit {k.rate_limit_per_min}/min
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      k.status === "active"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {k.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleKeyAction(k.id, "regenerate")}
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1 hover:bg-neutral-100"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Regenerate</span>
                  </button>
                  {k.status === "active" && (
                    <button
                      type="button"
                      onClick={() => handleKeyAction(k.id, "revoke")}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-red-600 hover:bg-red-50"
                    >
                      <ShieldAlert className="h-3 w-3" />
                      <span>Revoke</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
            {keys.length === 0 && (
              <p className="py-4 text-center text-xs text-neutral-500">No API keys yet. Generate one above.</p>
            )}
          </div>
        </section>

        {/* My Telegram bots */}
        <section className="rounded-2xl border border-neutral-200 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold">My Telegram bots</h2>
              <p className="text-xs text-neutral-500">
                Bot ដែលភ្ជាប់តាមលីង invite របស់ admin — ឆ្លើយដោយខួរក្បាល DOPIE ហើយសារទាំងអស់នៅក្នុងគណនីអ្នក។
              </p>
            </div>
          </div>
          {bots.length === 0 ? (
            <p className="text-xs text-neutral-500">
              មិនមាន bot ភ្ជាប់ទេ។ បើ admin ផ្តល់លីង invite មកអ្នក បើកវាដើម្បីភ្ជាប់ bot របស់អ្នក។
            </p>
          ) : (
            <div className="space-y-2">
              {bots.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold">
                      {b.bot_username ? "@" + b.bot_username : b.label || "Telegram bot"}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-neutral-500">
                      {b.bot_token_masked || ""} · {b.status}
                      {b.last_seen_at ? " · " + new Date(b.last_seen_at).toLocaleString() : ""}
                    </p>
                  </div>
                  {b.status === "active" && (
                    <button
                      type="button"
                      onClick={() => disconnectBot(b.handle)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs text-red-600 hover:bg-red-50"
                    >
                      <ShieldAlert className="h-3 w-3" />
                      <span>ផ្តាច់</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* TRA Cloud AI MCP Connection */}
        <section className="rounded-2xl border border-neutral-200 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold">TRA Cloud AI MCP</h2>
              <p className="text-xs text-neutral-500">
                Connect external Cloud AI platforms via Streamable HTTP (JSON-RPC 2.0)
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              MCP Ready
            </span>
          </div>
          <div className="rounded-xl bg-neutral-50 p-3 font-mono text-xs text-neutral-800 space-y-1">
            <p><strong>Endpoint:</strong> https://traa.cc.cd/api/mcp</p>
            <p><strong>Auth:</strong> Authorization: Bearer &lt;YOUR_TRA_API_KEY&gt;</p>
            <p><strong>Tools:</strong> tra_chat, tra_models, tra_generate, tra_usage, tra_balance</p>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(
                JSON.stringify(
                  {
                    mcpServers: {
                      "tra-cloud-ai": {
                        url: "https://traa.cc.cd/api/mcp",
                        headers: { Authorization: "Bearer YOUR_TRA_API_KEY" },
                      },
                    },
                  },
                  null,
                  2
                )
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3 py-1.5 text-xs font-medium hover:bg-neutral-100"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Copy MCP Config</span>
          </button>
        </section>

        {/* Request History */}
        <section className="rounded-2xl border border-neutral-200 p-5">
          <h2 className="mb-3 text-sm font-bold">Recent Request History</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 text-neutral-500">
                <tr>
                  <th className="py-2 pr-4">Method</th>
                  <th className="py-2 pr-4">Endpoint</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Latency</th>
                  <th className="py-2">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2 pr-4 font-mono font-semibold">{l.method}</td>
                    <td className="py-2 pr-4 font-mono">{l.endpoint}</td>
                    <td className="py-2 pr-4">{l.status_code}</td>
                    <td className="py-2 pr-4">{l.latency_ms}ms</td>
                    <td className="py-2 text-neutral-500">{new Date(l.created_at).toLocaleTimeString()}</td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-neutral-500">
                      No requests logged yet. Test an endpoint in the Playground!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
