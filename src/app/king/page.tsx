"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  Bot,
  BookOpen,
  Crown,
  Inbox,
  Cpu,
  Database,
  Key,
  LayoutDashboard,
  ListChecks,
  LogOut,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Users,
} from "lucide-react";
import { TraLogo } from "@/components/TraLogo";

interface Stats {
  users: number;
  activeUsers: number;
  admins: number;
  keys: number;
  activeKeys: number;
  sessions: number;
  memories: number;
  logs: number;
  mcpServers: number;
  khmerWords: number;
  telegramBots: number;
}

interface RecentLog {
  id: string;
  method: string;
  endpoint: string;
  status_code: number;
  latency_ms: number;
  created_at: string;
  user_email?: string | null;
}

type Tab =
  | "overview"
  | "users"
  | "keys"
  | "logs"
  | "sessions"
  | "memories"
  | "mcp"
  | "words"
  | "bots"
  | "requests"
  | "everything";

const TABS: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "overview", label: "ទិដ្ឋភាពទូទៅ", icon: LayoutDashboard },
  { id: "users", label: "អ្នកប្រើ", icon: Users },
  { id: "keys", label: "API Keys", icon: Key },
  { id: "logs", label: "Logs", icon: Activity },
  { id: "sessions", label: "Sessions", icon: MessageSquare },
  { id: "memories", label: "Memory", icon: Database },
  { id: "mcp", label: "MCP", icon: Cpu },
  { id: "words", label: "ពាក្យខ្មែរ", icon: BookOpen },
  { id: "requests", label: "ពាក្យសុំ", icon: Inbox },
  { id: "bots", label: "Telegram Bots", icon: Bot },
  { id: "everything", label: "អ្វីៗទាំងអស់", icon: ListChecks },
];

function StatTile({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4">
      <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">{label}</p>
      <p className="mt-1.5 text-2xl font-bold tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-neutral-400">{hint}</p>}
    </div>
  );
}

function StatusBadge({ code }: { code: number }) {
  const ok = code >= 200 && code < 400;
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
        ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
      }`}
    >
      {code}
    </span>
  );
}

function fmtTime(ts: string | number | null | undefined) {
  if (!ts) return "—";
  const d = typeof ts === "number" ? new Date(ts) : new Date(String(ts));
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
}

export default function KingPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [busy, setBusy] = useState(false);

  const [tab, setTab] = useState<Tab>("overview");
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentLogs, setRecentLogs] = useState<RecentLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState("");

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2600);
  }, []);

  // Gate: only a signed-in admin may see the panel.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        if (alive) setIsAdmin(res.ok && data?.user?.role === "admin");
      } catch {
        if (alive) setIsAdmin(false);
      } finally {
        if (alive) setChecking(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/king/overview");
      if (res.status === 401 || res.status === 403) {
        setIsAdmin(false);
        return;
      }
      const d = await res.json();
      setStats(d.stats || null);
      setRecentLogs(d.recentLogs || []);
    } catch {
      flash("ទាញទិន្នន័យបរាជ័យ");
    } finally {
      setLoading(false);
    }
  }, [flash]);

  useEffect(() => {
    if (isAdmin) loadOverview();
  }, [isAdmin, loadOverview]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "ចូលបរាជ័យ");
        return;
      }
      if (data?.user?.role !== "admin") {
        setAuthError("គណនីនេះមិនមែនជា admin ទេ។");
        await fetch("/api/auth/logout", { method: "POST" });
        return;
      }
      setIsAdmin(true);
    } catch {
      setAuthError("បណ្តាញមានបញ្ហា។ សូមព្យាយាមម្តងទៀត។");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setIsAdmin(false);
    setStats(null);
    router.push("/");
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50 text-sm text-neutral-500">
        កំពុងពិនិត្យសិទ្ធិ...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm"
        >
          <div className="mb-5 flex flex-col items-center text-center">
            <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-black text-white">
              <Crown className="h-6 w-6" />
            </div>
            <h1 className="text-lg font-bold tracking-tight">King Control</h1>
            <p className="mt-1 text-xs text-neutral-500">
              ផ្ទាំងគ្រប់គ្រងគ្រប់អ្វីៗ — សម្រាប់ admin ប៉ុណ្ណោះ
            </p>
          </div>

          <div className="space-y-3">
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="username"
              autoComplete="username"
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-black"
              autoFocus
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="លេខសម្ងាត់"
              autoComplete="current-password"
              className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-black"
            />
            {authError && <p className="text-xs text-red-600">{authError}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-black py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              {busy ? "កំពុងចូល..." : "ចូលប្រើប្រាស់"}
            </button>
          </div>

          <div className="mt-4 text-center">
            <Link href="/" className="text-xs text-neutral-500 hover:text-black">
              ← ត្រឡប់ទៅ Chat
            </Link>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 md:px-8">
          <div className="flex items-center gap-3">
            <TraLogo size={32} />
            <div>
              <h1 className="flex items-center gap-1.5 text-base font-bold tracking-tight">
                <Crown className="h-4 w-4" />
                King Control
              </h1>
              <p className="text-[11px] text-neutral-500">គ្រប់គ្រងអ្នកប្រើ, keys, logs, data</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadOverview}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium hover:bg-neutral-100"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">ធ្វើបច្ចុប្បន្នភាព</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">ចាកចេញ</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-5 md:px-8">
        <div className="mb-5 flex flex-wrap gap-1.5">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                tab === id
                  ? "bg-black text-white"
                  : "border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {tab === "overview" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <StatTile label="អ្នកប្រើ" value={stats?.users ?? "—"} hint={`${stats?.activeUsers ?? 0} សកម្ម`} />
              <StatTile label="Admin" value={stats?.admins ?? "—"} />
              <StatTile label="API Keys" value={stats?.keys ?? "—"} hint={`${stats?.activeKeys ?? 0} សកម្ម`} />
              <StatTile label="Sessions" value={stats?.sessions ?? "—"} />
              <StatTile label="Logs" value={stats?.logs ?? "—"} />
              <StatTile label="Memory" value={stats?.memories ?? "—"} />
              <StatTile label="MCP Servers" value={stats?.mcpServers ?? "—"} />
              <StatTile label="ពាក្យខ្មែរ" value={stats?.khmerWords ?? "—"} />
            </div>

            <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
              <div className="border-b border-neutral-200 px-5 py-3">
                <h2 className="text-sm font-semibold">API Log ថ្មីៗ</h2>
              </div>
              {recentLogs.length === 0 ? (
                <p className="p-8 text-center text-sm text-neutral-500">មិនមាន log ទេ។</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-neutral-50 text-[11px] uppercase tracking-wide text-neutral-500">
                      <tr>
                        <th className="px-5 py-2.5 font-medium">ពេលវេលា</th>
                        <th className="px-5 py-2.5 font-medium">Method</th>
                        <th className="px-5 py-2.5 font-medium">Endpoint</th>
                        <th className="px-5 py-2.5 font-medium">Status</th>
                        <th className="px-5 py-2.5 font-medium">ms</th>
                        <th className="px-5 py-2.5 font-medium">អ្នកប្រើ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {recentLogs.map((l) => (
                        <tr key={l.id} className="hover:bg-neutral-50">
                          <td className="whitespace-nowrap px-5 py-2.5 text-xs text-neutral-500">
                            {fmtTime(l.created_at)}
                          </td>
                          <td className="px-5 py-2.5 text-xs font-medium">{l.method}</td>
                          <td className="max-w-[220px] truncate px-5 py-2.5 text-xs">{l.endpoint}</td>
                          <td className="px-5 py-2.5">
                            <StatusBadge code={l.status_code} />
                          </td>
                          <td className="px-5 py-2.5 text-xs tabular-nums text-neutral-500">
                            {l.latency_ms}
                          </td>
                          <td className="px-5 py-2.5 text-xs text-neutral-500">
                            {l.user_email || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "users" && <UsersPanel flash={flash} />}
        {tab === "keys" && <KeysPanel flash={flash} />}
        {tab === "logs" && <LogsPanel />}
        {tab === "sessions" && <SessionsPanel flash={flash} />}
        {tab === "memories" && <MemoriesPanel flash={flash} />}
        {tab === "mcp" && <McpPanel flash={flash} />}
        {tab === "words" && <WordsPanel flash={flash} />}
        {tab === "requests" && <RequestsPanel flash={flash} />}
        {tab === "bots" && <BotsPanel flash={flash} />}
        {tab === "everything" && <EverythingPanel flash={flash} />}
      </div>

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 rounded-xl bg-black px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ panels */

/* "អ្វីៗទាំងអស់" — every activity source merged into one newest-first feed. */

interface ActivityItem {
  id: string;
  kind: string;
  title: string;
  detail: string;
  who: string;
  at: string;
}

const ACTIVITY_LABELS: { id: string; label: string }[] = [
  { id: "", label: "ទាំងអស់" },
  { id: "user", label: "គណនី" },
  { id: "chat", label: "Chat" },
  { id: "session", label: "Sessions" },
  { id: "memory", label: "Memory" },
  { id: "key", label: "API Keys" },
  { id: "api", label: "API Logs" },
  { id: "telegram", label: "Telegram" },
  { id: "bot", label: "Bots" },
  { id: "word", label: "ពាក្យខ្មែរ" },
];

const ACTIVITY_COLORS: Record<string, string> = {
  user: "bg-indigo-100 text-indigo-800",
  chat: "bg-emerald-100 text-emerald-800",
  session: "bg-emerald-100 text-emerald-800",
  memory: "bg-violet-100 text-violet-800",
  key: "bg-amber-100 text-amber-800",
  api: "bg-neutral-200 text-neutral-800",
  telegram: "bg-sky-100 text-sky-800",
  bot: "bg-cyan-100 text-cyan-800",
  word: "bg-rose-100 text-rose-800",
};

function EverythingPanel({ flash }: { flash: (m: string) => void }) {
  const [kind, setKind] = useState("");
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [auto, setAuto] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/king/activity" + (kind ? "?kind=" + kind : ""));
      if (res.status === 401 || res.status === 403) {
        flash("អ្នកមិនមែន admin ទេ");
        return;
      }
      const d = await res.json();
      setItems(d.items || []);
      setCounts(d.counts || {});
      setTotal(d.total || 0);
    } catch {
      flash("ទាញទិន្នន័យបរាជ័យ");
    } finally {
      setLoading(false);
    }
  }, [kind, flash]);

  useEffect(() => {
    load();
  }, [load]);

  // Live refresh every 15s while the tab is open.
  useEffect(() => {
    if (!auto) return;
    const t = window.setInterval(load, 15_000);
    return () => window.clearInterval(t);
  }, [auto, load]);

  const totalAll = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {ACTIVITY_LABELS.map((f) => (
            <button
              key={f.id || "all"}
              type="button"
              onClick={() => setKind(f.id)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
                kind === f.id
                  ? "bg-black text-white"
                  : "border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400"
              }`}
            >
              {f.label}
              {f.id && counts[f.id] ? (
                <span className="ml-1 text-neutral-400">{counts[f.id]}</span>
              ) : null}
              {!f.id && totalAll ? (
                <span className="ml-1 opacity-60">{totalAll}</span>
              ) : null}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAuto((v) => !v)}
            className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
              auto ? "bg-emerald-100 text-emerald-800" : "border border-neutral-200 bg-white text-neutral-500"
            }`}
          >
            {auto ? "Auto-refresh បើក" : "Auto-refresh បិទ"}
          </button>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-[11px] font-medium text-neutral-700 hover:border-neutral-400"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> ផ្ទុកឡើងវិញ
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3">
          <h2 className="text-sm font-semibold">សកម្មភាពទាំងអស់</h2>
          <span className="text-[11px] text-neutral-500">
            បង្ហាញ {items.length} / {total}
          </span>
        </div>
        {items.length === 0 ? (
          <p className="p-10 text-center text-sm text-neutral-500">
            {loading ? "កំពុងផ្ទុក..." : "មិនមានសកម្មភាពទេ។"}
          </p>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {items.map((it) => (
              <li key={it.id} className="flex flex-wrap items-start gap-3 px-5 py-3 hover:bg-neutral-50">
                <span
                  className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    ACTIVITY_COLORS[it.kind] || "bg-neutral-100 text-neutral-600"
                  }`}
                >
                  {it.kind}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-neutral-900">{it.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-neutral-500">{it.detail}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-mono text-[11px] text-neutral-500">{it.who}</p>
                  <p className="mt-0.5 whitespace-nowrap text-[11px] tabular-nums text-neutral-400">
                    {fmtTime(it.at)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function useJsonFetch<T>(url: string, key: string, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(url);
      const d = await res.json();
      setData((d?.[key] as T) ?? ([] as unknown as T));
    } catch {
      setData(([] as unknown) as T);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, key, ...deps]);
  useEffect(() => {
    load();
  }, [load]);
  return { data, loading, reload: load, setData };
}

interface TelegramLinkRow {
  telegram_id: string;
  telegram_username: string | null;
  last_seen_at: string;
}

interface UserRow {
  id: string;
  username: string | null;
  user_code: string | null;
  email: string | null;
  name: string;
  role: string;
  is_active: boolean;
  created_at: string;
  key_count: number;
  telegram_links?: TelegramLinkRow[];
}

function UsersPanel({ flash }: { flash: (m: string) => void }) {
  const { data, loading, reload, setData } = useJsonFetch<UserRow[]>("/api/king/users", "users");
  const users = data || [];
  const [newUser, setNewUser] = useState({ name: "", username: "", email: "", password: "", role: "user" });
  const [creating, setCreating] = useState(false);

  async function createUser(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/king/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newUser),
      });
      const d = await res.json();
      if (!res.ok) return flash(d.error || "បង្កើតបរាជ័យ");
      setNewUser({ name: "", username: "", email: "", password: "", role: "user" });
      flash("បង្កើតអ្នកប្រើរួចរាល់");
      await reload();
    } finally {
      setCreating(false);
    }
  }

  async function patchUser(id: string, patch: Record<string, unknown>) {
    const res = await fetch("/api/king/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, patch }),
    });
    const d = await res.json();
    if (!res.ok) return flash(d.error || "កែបរាជ័យ");
    // A password change sends no user row back, and role/active changes affect
    // the last-admin guard, so always re-read the list.
    await reload();
    flash("បានកែ");
  }

  async function removeUser(u: UserRow) {
    if (!window.confirm(`លុប ${u.username || u.email || u.id}?`)) return;
    const res = await fetch(`/api/king/users?id=${encodeURIComponent(u.id)}`, { method: "DELETE" });
    const d = await res.json();
    if (!res.ok) return flash(d.error || "លុបបរាជ័យ");
    setData((prev) => (prev || []).filter((x) => x.id !== u.id));
    flash("បានលុប");
  }

  return (
    <div className="space-y-5">
      <form onSubmit={createUser} className="rounded-2xl border border-neutral-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold">បង្កើតអ្នកប្រើថ្មី</h2>
        <div className="grid gap-2 sm:grid-cols-5">
          <input
            value={newUser.name}
            onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
            placeholder="ឈ្មោះ"
            className="rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-black"
          />
          <input
            value={newUser.username}
            onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
            placeholder="username (a-z0-9._-)"
            className="rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-black"
          />
          <input
            value={newUser.email}
            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            placeholder="email (optional)"
            type="email"
            className="rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-black"
          />
          <input
            value={newUser.password}
            onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
            placeholder="លេខសម្ងាត់ (≥6)"
            type="password"
            className="rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-black"
          />
          <div className="flex gap-2">
            <select
              value={newUser.role}
              onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
              className="flex-1 rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-black"
            >
              <option value="user">user</option>
              <option value="admin">admin</option>
            </select>
            <button
              type="submit"
              disabled={creating}
              className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              បង្កើត
            </button>
          </div>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <div className="border-b border-neutral-200 px-5 py-3">
          <h2 className="text-sm font-semibold">អ្នកប្រើទាំងអស់ ({users.length})</h2>
        </div>
        {loading ? (
          <p className="p-8 text-center text-sm text-neutral-500">កំពុងទាញ...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-[11px] uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="px-5 py-2.5 font-medium">ឈ្មោះ / ID</th>
                  <th className="px-5 py-2.5 font-medium">Username</th>
                  <th className="px-5 py-2.5 font-medium">Telegram</th>
                  <th className="px-5 py-2.5 font-medium">Role</th>
                  <th className="px-5 py-2.5 font-medium">សកម្ម</th>
                  <th className="px-5 py-2.5 font-medium">Keys</th>
                  <th className="px-5 py-2.5 text-right font-medium">សកម្មភាព</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-neutral-50">
                    <td className="px-5 py-2.5">
                      <div className="font-medium">{u.name}</div>
                      <div className="font-mono text-[11px] font-semibold text-neutral-500">
                        {u.user_code || "—"}
                      </div>
                    </td>
                    <td className="px-5 py-2.5 font-mono text-xs text-neutral-600">
                      {u.username || "—"}
                    </td>
                    <td className="px-5 py-2.5 text-xs text-neutral-600">
                      {(u.telegram_links || []).length === 0 ? (
                        <span className="text-neutral-300">—</span>
                      ) : (
                        (u.telegram_links || []).map((l) => (
                          <div key={l.telegram_id} className="whitespace-nowrap">
                            <span className="font-mono">{l.telegram_id}</span>
                            {l.telegram_username ? (
                              <span className="ml-1 text-neutral-400">@{l.telegram_username}</span>
                            ) : null}
                          </div>
                        ))
                      )}
                    </td>
                    <td className="px-5 py-2.5">
                      <select
                        value={u.role}
                        onChange={(e) => patchUser(u.id, { role: e.target.value })}
                        className="rounded-lg border border-neutral-200 px-2 py-1 text-xs outline-none"
                      >
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-5 py-2.5">
                      <button
                        type="button"
                        onClick={() => patchUser(u.id, { is_active: !u.is_active })}
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          u.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-neutral-200 text-neutral-600"
                        }`}
                      >
                        {u.is_active ? "បើក" : "បិទ"}
                      </button>
                    </td>
                    <td className="px-5 py-2.5 text-xs tabular-nums text-neutral-500">{u.key_count}</td>
                    <td className="px-5 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          const pw = window.prompt(`លេខសម្ងាត់ថ្មីសម្រាប់ ${u.username || u.email || u.id} (≥6):`);
                          if (pw) patchUser(u.id, { password: pw });
                        }}
                        className="mr-1 rounded-lg px-2.5 py-1 text-xs text-neutral-500 hover:bg-neutral-200 hover:text-black"
                      >
                        ប្តូរសម្ងាត់
                      </button>
                      <button
                        type="button"
                        onClick={() => removeUser(u)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        លុប
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

interface KeyRow {
  id: string;
  name: string;
  key_prefix: string;
  status: string;
  rate_limit_per_min: number;
  created_at: string;
  last_used_at: string | null;
  user_email: string | null;
}

function KeysPanel({ flash }: { flash: (m: string) => void }) {
  const { data, loading, setData } = useJsonFetch<KeyRow[]>("/api/king/keys", "keys");
  const keys = data || [];

  async function patchKey(id: string, body: Record<string, unknown>) {
    const res = await fetch("/api/king/keys", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...body }),
    });
    const d = await res.json();
    if (!res.ok) return flash(d.error || "កែបរាជ័យ");
    setData((prev) => (prev || []).map((k) => (k.id === id ? { ...k, ...body } : k)) as KeyRow[]);
    flash("បានកែ");
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
      <div className="border-b border-neutral-200 px-5 py-3">
        <h2 className="text-sm font-semibold">API Keys ទាំងអស់ ({keys.length})</h2>
      </div>
      {loading ? (
        <p className="p-8 text-center text-sm text-neutral-500">កំពុងទាញ...</p>
      ) : keys.length === 0 ? (
        <p className="p-8 text-center text-sm text-neutral-500">មិនមាន key ទេ។</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 text-[11px] uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-5 py-2.5 font-medium">ឈ្មោះ</th>
                <th className="px-5 py-2.5 font-medium">Prefix</th>
                <th className="px-5 py-2.5 font-medium">ម្ចាស់</th>
                <th className="px-5 py-2.5 font-medium">ស្ថានភាព</th>
                <th className="px-5 py-2.5 font-medium">កំណត់/នាទី</th>
                <th className="px-5 py-2.5 font-medium">ប្រើចុងក្រោយ</th>
                <th className="px-5 py-2.5 text-right font-medium">សកម្មភាព</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {keys.map((k) => (
                <tr key={k.id} className="hover:bg-neutral-50">
                  <td className="px-5 py-2.5 font-medium">{k.name}</td>
                  <td className="px-5 py-2.5 font-mono text-xs text-neutral-500">{k.key_prefix}</td>
                  <td className="px-5 py-2.5 text-xs text-neutral-600">{k.user_email || "—"}</td>
                  <td className="px-5 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        k.status === "active"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {k.status}
                    </span>
                  </td>
                  <td className="px-5 py-2.5">
                    <input
                      type="number"
                      defaultValue={k.rate_limit_per_min}
                      onBlur={(e) => {
                        const v = Number(e.target.value);
                        if (v && v !== k.rate_limit_per_min) patchKey(k.id, { rate_limit_per_min: v });
                      }}
                      className="w-20 rounded-lg border border-neutral-200 px-2 py-1 text-xs outline-none"
                    />
                  </td>
                  <td className="px-5 py-2.5 text-xs text-neutral-500">{fmtTime(k.last_used_at)}</td>
                  <td className="px-5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        patchKey(k.id, { status: k.status === "active" ? "revoked" : "active" })
                      }
                      className="rounded-lg px-2.5 py-1 text-xs text-neutral-600 hover:bg-neutral-200 hover:text-black"
                    >
                      {k.status === "active" ? "Revoke" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

interface LogRow {
  id: string;
  method: string;
  endpoint: string;
  status_code: number;
  latency_ms: number;
  created_at: string;
  user_email: string | null;
}

function LogsPanel() {
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState("");
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetch(`/api/king/logs?page=${page}${status ? `&status=${status}` : ""}`)
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        setLogs(d.logs || []);
        setTotal(d.total || 0);
        setHasMore(Boolean(d.hasMore));
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [page, status]);

  return (
    <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 px-5 py-3">
        <h2 className="text-sm font-semibold">API Logs ({total})</h2>
        <div className="flex items-center gap-2">
          <select
            value={status}
            onChange={(e) => {
              setPage(0);
              setStatus(e.target.value);
            }}
            className="rounded-lg border border-neutral-200 px-2 py-1 text-xs outline-none"
          >
            <option value="">ទាំងអស់</option>
            <option value="ok">2xx/3xx</option>
            <option value="error">4xx/5xx</option>
          </select>
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="rounded-lg border border-neutral-200 px-2.5 py-1 text-xs disabled:opacity-40"
          >
            ←
          </button>
          <span className="text-xs text-neutral-500">ទំព័រ {page + 1}</span>
          <button
            type="button"
            disabled={!hasMore}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-neutral-200 px-2.5 py-1 text-xs disabled:opacity-40"
          >
            →
          </button>
        </div>
      </div>
      {loading ? (
        <p className="p-8 text-center text-sm text-neutral-500">កំពុងទាញ...</p>
      ) : logs.length === 0 ? (
        <p className="p-8 text-center text-sm text-neutral-500">មិនមាន log ទេ។</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 text-[11px] uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-5 py-2.5 font-medium">ពេលវេលា</th>
                <th className="px-5 py-2.5 font-medium">Method</th>
                <th className="px-5 py-2.5 font-medium">Endpoint</th>
                <th className="px-5 py-2.5 font-medium">Status</th>
                <th className="px-5 py-2.5 font-medium">ms</th>
                <th className="px-5 py-2.5 font-medium">អ្នកប្រើ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-neutral-50">
                  <td className="whitespace-nowrap px-5 py-2.5 text-xs text-neutral-500">
                    {fmtTime(l.created_at)}
                  </td>
                  <td className="px-5 py-2.5 text-xs font-medium">{l.method}</td>
                  <td className="max-w-[240px] truncate px-5 py-2.5 text-xs">{l.endpoint}</td>
                  <td className="px-5 py-2.5">
                    <StatusBadge code={l.status_code} />
                  </td>
                  <td className="px-5 py-2.5 text-xs tabular-nums text-neutral-500">{l.latency_ms}</td>
                  <td className="px-5 py-2.5 text-xs text-neutral-500">{l.user_email || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

interface SessionRow {
  id: string;
  title: string;
  model: string;
  updated_at: number;
  message_count: number;
  user_email: string | null;
  messages: { role?: string; content?: string }[];
}

function SessionsPanel({ flash }: { flash: (m: string) => void }) {
  const { data, loading, setData } = useJsonFetch<SessionRow[]>("/api/king/sessions", "sessions");
  const sessions = data || [];
  const [viewing, setViewing] = useState<SessionRow | null>(null);

  async function removeSession(id: string) {
    if (!window.confirm("លុប session នេះ?")) return;
    const res = await fetch(`/api/king/sessions?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) return flash("លុបបរាជ័យ");
    setData((prev) => (prev || []).filter((s) => s.id !== id));
    flash("បានលុប");
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
      <div className="border-b border-neutral-200 px-5 py-3">
        <h2 className="text-sm font-semibold">Chat Sessions ({sessions.length})</h2>
      </div>
      {loading ? (
        <p className="p-8 text-center text-sm text-neutral-500">កំពុងទាញ...</p>
      ) : sessions.length === 0 ? (
        <p className="p-8 text-center text-sm text-neutral-500">មិនមាន session ទេ។</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 text-[11px] uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-5 py-2.5 font-medium">ចំណងជើង</th>
                <th className="px-5 py-2.5 font-medium">ម្ចាស់</th>
                <th className="px-5 py-2.5 font-medium">Model</th>
                <th className="px-5 py-2.5 font-medium">សារ</th>
                <th className="px-5 py-2.5 font-medium">ពេលវេលា</th>
                <th className="px-5 py-2.5 text-right font-medium">សកម្មភាព</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {sessions.map((s) => (
                <tr key={s.id} className="hover:bg-neutral-50">
                  <td className="max-w-[220px] truncate px-5 py-2.5 font-medium">{s.title}</td>
                  <td className="px-5 py-2.5 text-xs text-neutral-600">{s.user_email || "—"}</td>
                  <td className="px-5 py-2.5 font-mono text-xs text-neutral-500">{s.model}</td>
                  <td className="px-5 py-2.5 text-xs tabular-nums text-neutral-500">{s.message_count}</td>
                  <td className="px-5 py-2.5 text-xs text-neutral-500">{fmtTime(s.updated_at)}</td>
                  <td className="px-5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => setViewing(s)}
                      className="mr-1 rounded-lg px-2.5 py-1 text-xs text-neutral-600 hover:bg-neutral-200 hover:text-black"
                    >
                      មើល
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSession(s.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      លុប
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[80vh] w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3">
              <h3 className="truncate text-sm font-semibold">{viewing.title}</h3>
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="rounded-lg px-2 py-1 text-xs text-neutral-500 hover:bg-neutral-100"
              >
                បិទ
              </button>
            </div>
            <div className="max-h-[60vh] space-y-3 overflow-y-auto p-5">
              {(viewing.messages || []).map((m, i) => (
                <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
                  <p className="mb-1 text-[10px] uppercase tracking-wide text-neutral-400">
                    {m.role}
                  </p>
                  <p className="inline-block max-w-[85%] whitespace-pre-wrap rounded-xl bg-neutral-100 px-3 py-2 text-left text-xs">
                    {m.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface MemoryRow {
  id: string;
  profile_name: string;
  fact: string;
  created_at: string;
}

function MemoriesPanel({ flash }: { flash: (m: string) => void }) {
  const { data, loading, setData } = useJsonFetch<MemoryRow[]>("/api/king/memories", "memories");
  const memories = data || [];
  const [profile, setProfile] = useState("");
  const [fact, setFact] = useState("");

  async function addMemory(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/king/memories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile_name: profile, fact }),
    });
    const d = await res.json();
    if (!res.ok) return flash(d.error || "បរាជ័យ");
    setProfile("");
    setFact("");
    setData((prev) => [d.memory, ...(prev || [])] as MemoryRow[]);
    flash("បានបន្ថែម");
  }

  async function removeMemory(id: string) {
    const res = await fetch(`/api/king/memories?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) return flash("លុបបរាជ័យ");
    setData((prev) => (prev || []).filter((m) => m.id !== id));
    flash("បានលុប");
  }

  return (
    <div className="space-y-5">
      <form onSubmit={addMemory} className="rounded-2xl border border-neutral-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold">បន្ថែម memory</h2>
        <div className="flex flex-wrap gap-2">
          <input
            value={profile}
            onChange={(e) => setProfile(e.target.value)}
            placeholder="profile_name (email)"
            className="min-w-[200px] flex-1 rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-black"
          />
          <input
            value={fact}
            onChange={(e) => setFact(e.target.value)}
            placeholder="fact"
            className="min-w-[240px] flex-[2] rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-black"
          />
          <button
            type="submit"
            className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
          >
            បន្ថែម
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <div className="border-b border-neutral-200 px-5 py-3">
          <h2 className="text-sm font-semibold">Memory ទាំងអស់ ({memories.length})</h2>
        </div>
        {loading ? (
          <p className="p-8 text-center text-sm text-neutral-500">កំពុងទាញ...</p>
        ) : memories.length === 0 ? (
          <p className="p-8 text-center text-sm text-neutral-500">មិនមាន memory ទេ។</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-[11px] uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Profile</th>
                  <th className="px-5 py-2.5 font-medium">Fact</th>
                  <th className="px-5 py-2.5 font-medium">ពេលវេលា</th>
                  <th className="px-5 py-2.5 text-right font-medium">សកម្មភាព</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {memories.map((m) => (
                  <tr key={m.id} className="hover:bg-neutral-50">
                    <td className="px-5 py-2.5 text-xs text-neutral-600">{m.profile_name}</td>
                    <td className="max-w-[320px] truncate px-5 py-2.5 text-xs">{m.fact}</td>
                    <td className="px-5 py-2.5 text-xs text-neutral-500">{fmtTime(m.created_at)}</td>
                    <td className="px-5 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => removeMemory(m.id)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        លុប
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

interface McpRow {
  id: string;
  name: string;
  url: string;
  transport: string;
  status: string;
  tools: unknown[];
  disabled_tools: unknown[];
  last_connected_at: string | null;
}

function McpPanel({ flash }: { flash: (m: string) => void }) {
  const { data, loading, setData } = useJsonFetch<McpRow[]>("/api/king/mcp-servers", "servers");
  const servers = data || [];

  async function patchServer(id: string, body: Record<string, unknown>) {
    const res = await fetch("/api/king/mcp-servers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...body }),
    });
    const d = await res.json();
    if (!res.ok) return flash(d.error || "កែបរាជ័យ");
    setData((prev) => (prev || []).map((s) => (s.id === id ? { ...s, ...body } : s)) as McpRow[]);
    flash("បានកែ");
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
      <div className="border-b border-neutral-200 px-5 py-3">
        <h2 className="text-sm font-semibold">MCP Servers ({servers.length})</h2>
      </div>
      {loading ? (
        <p className="p-8 text-center text-sm text-neutral-500">កំពុងទាញ...</p>
      ) : servers.length === 0 ? (
        <p className="flex items-center justify-center gap-2 p-8 text-center text-sm text-neutral-500">
          <ShieldAlert className="h-4 w-4" />
          មិនមាន MCP server ទេ។ បន្ថែមនៅ /mcp
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 text-[11px] uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-5 py-2.5 font-medium">ឈ្មោះ</th>
                <th className="px-5 py-2.5 font-medium">URL</th>
                <th className="px-5 py-2.5 font-medium">Tools</th>
                <th className="px-5 py-2.5 font-medium">ស្ថានភាព</th>
                <th className="px-5 py-2.5 text-right font-medium">សកម្មភាព</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {servers.map((s) => (
                <tr key={s.id} className="hover:bg-neutral-50">
                  <td className="px-5 py-2.5 font-medium">{s.name}</td>
                  <td className="max-w-[220px] truncate px-5 py-2.5 text-xs text-neutral-500">{s.url}</td>
                  <td className="px-5 py-2.5 text-xs tabular-nums text-neutral-500">
                    {Array.isArray(s.tools) ? s.tools.length : 0}
                  </td>
                  <td className="px-5 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        s.status === "connected"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-neutral-200 text-neutral-600"
                      }`}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="px-5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        patchServer(s.id, {
                          status: s.status === "connected" ? "disconnected" : "connected",
                        })
                      }
                      className="rounded-lg px-2.5 py-1 text-xs text-neutral-600 hover:bg-neutral-200 hover:text-black"
                    >
                      {s.status === "connected" ? "Disconnect" : "Connect"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

interface WordRow {
  id: number;
  word: string;
  created_at: string;
}

function WordsPanel({ flash }: { flash: (m: string) => void }) {
  const { data, loading, setData } = useJsonFetch<WordRow[]>("/api/king/words", "words");
  const words = data || [];
  const [word, setWord] = useState("");

  async function addWord(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/king/words", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ word }),
    });
    const d = await res.json();
    if (!res.ok) return flash(d.error || "បរាជ័យ");
    setWord("");
    setData((prev) => [d.word, ...(prev || [])] as WordRow[]);
    flash("បានបន្ថែម");
  }

  async function removeWord(id: number) {
    const res = await fetch(`/api/king/words?id=${encodeURIComponent(String(id))}`, {
      method: "DELETE",
    });
    if (!res.ok) return flash("លុបបរាជ័យ");
    setData((prev) => (prev || []).filter((w) => w.id !== id));
    flash("បានលុប");
  }

  return (
    <div className="space-y-5">
      <form onSubmit={addWord} className="flex flex-wrap gap-2 rounded-2xl border border-neutral-200 bg-white p-4">
        <input
          value={word}
          onChange={(e) => setWord(e.target.value)}
          placeholder="ពាក្យខ្មែរ"
          className="min-w-[200px] flex-1 rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-black"
        />
        <button
          type="submit"
          className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
        >
          បន្ថែម
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <div className="border-b border-neutral-200 px-5 py-3">
          <h2 className="text-sm font-semibold">ពាក្យខ្មែរ ({words.length})</h2>
        </div>
        {loading ? (
          <p className="p-8 text-center text-sm text-neutral-500">កំពុងទាញ...</p>
        ) : words.length === 0 ? (
          <p className="p-8 text-center text-sm text-neutral-500">មិនមានពាក្យទេ។</p>
        ) : (
          <div className="flex flex-wrap gap-2 p-5">
            {words.map((w) => (
              <span
                key={w.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1 text-sm"
              >
                {w.word}
                <button
                  type="button"
                  onClick={() => removeWord(w.id)}
                  className="text-neutral-400 hover:text-red-600"
                  aria-label="លុប"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------- Telegram Bots tab */

interface InviteRow {
  id: string;
  code: string;
  note: string | null;
  max_uses: number;
  uses: number;
  expires_at: string | null;
  revoked: boolean;
  created_at: string;
  last_used_at: string | null;
  state: string;
  url: string;
}

interface BotRow {
  id: string;
  bot_username: string | null;
  label: string | null;
  status: string;
  created_at: string;
  last_seen_at: string | null;
  owner_username: string | null;
  owner_user_code: string | null;
}

const INVITE_STATE_LABEL: Record<string, string> = {
  active: "ប្រើបាន",
  revoked: "បង្កាត់",
  expired: "ផុតកំណត់",
  exhausted: "ប្រើអស់",
  unknown: "មិនត្រឹមត្រូវ",
};

function BotsPanel({ flash }: { flash: (m: string) => void }) {
  const invites = useJsonFetch<InviteRow[]>("/api/king/invites", "invites");
  const bots = useJsonFetch<BotRow[]>("/api/telegram/bot?list=1", "bots");
  const [note, setNote] = useState("");
  const [creating, setCreating] = useState(false);
  const [lastCode, setLastCode] = useState("");
  const [lastLink, setLastLink] = useState("");

  async function createInvite(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      // One use, 24 hours, one bot — fixed on the server too.
      const res = await fetch("/api/king/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        flash(data?.error || "បង្កើតលីងបរាជ័យ");
        return;
      }
      setLastCode(data.invite?.code || "");
      setLastLink(data.invite?.url || "");
      setNote("");
      invites.reload();
      flash("បង្កើត code រួចរាល់");
    } catch {
      flash("បណ្តាញមានបញ្ហា");
    } finally {
      setCreating(false);
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      flash("ចម្លងរួចរាល់");
    } catch {
      flash("ចម្លងមិនបាន — សូមជ្រើសរើសដោយដៃ");
    }
  }

  async function toggleInvite(inv: InviteRow) {
    const action = inv.revoked ? "restore" : "revoke";
    const res = await fetch("/api/king/invites", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: inv.id, action }),
    });
    if (!res.ok) return flash("បរាជ័យ");
    invites.reload();
    flash(action === "revoke" ? "បានបង្កាត់លីង" : "បានបើកលីងវិញ");
  }

  async function removeInvite(id: string) {
    if (!window.confirm("លុបលីងនេះ?")) return;
    const res = await fetch(`/api/king/invites?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) return flash("លុបបរាជ័យ");
    invites.reload();
    flash("បានលុប");
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-neutral-200 bg-white p-5">
        <h2 className="text-sm font-semibold">បង្កើត code ភ្ជាប់ bot ថ្មី</h2>
        <p className="mt-1 text-xs text-neutral-500">
          Code មាន ៦ ខ្ទង់ · ប្រើបានតែម្តង · ផុតកំណត់ក្នុង ២៤ ម៉ោង · ភ្ជាប់បានតែ ១ bot។
          ផ្ញើ code ទៅអ្នកដែលចង់បាន bot ដូចយើង៖ គេបើក <span className="font-mono">/connect/bot</span> → ដាក់ code →
          បង្កើតគណនី → បញ្ចូល token bot ពី @BotFather។
          គ្មាន API key ត្រូវផ្តល់ទេ ហើយសារទាំងអស់នឹងបង្ហាញក្នុងគណនីគេ។
        </p>
        <form onSubmit={createInvite} className="mt-4 flex flex-wrap gap-3">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="ឈ្មោះ / កំណត់សម្គាល់ (ស្រេចចិត្ត)"
            className="min-w-[200px] flex-1 rounded-xl border border-neutral-200 px-3 py-2 text-sm outline-none focus:border-black"
          />
          <button
            type="submit"
            disabled={creating}
            className="shrink-0 rounded-xl bg-black px-5 py-2 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            {creating ? "..." : "បង្កើត code"}
          </button>
        </form>
        {lastCode && (
          <div className="mt-3 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-2xl font-bold tracking-[0.3em] text-emerald-900">
                {lastCode}
              </span>
              <button
                type="button"
                onClick={() => copy(lastCode)}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                ចម្លង code
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 break-all text-[11px] text-emerald-800">{lastLink}</code>
              <button
                type="button"
                onClick={() => copy(lastLink)}
                className="shrink-0 rounded-lg border border-emerald-300 px-3 py-1.5 text-xs font-semibold text-emerald-800"
              >
                ចម្លងលីង
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <div className="border-b border-neutral-200 px-5 py-3">
          <h2 className="text-sm font-semibold">លីង invite ({invites.data?.length || 0})</h2>
        </div>
        {invites.loading ? (
          <p className="p-8 text-center text-sm text-neutral-500">កំពុងទាញ...</p>
        ) : (invites.data || []).length === 0 ? (
          <p className="p-8 text-center text-sm text-neutral-500">មិនមានលីងទេ។</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-[11px] uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="px-5 py-2.5 font-medium">ស្ថានភាព</th>
                  <th className="px-5 py-2.5 font-medium">លីង</th>
                  <th className="px-5 py-2.5 font-medium">សម្គាល់</th>
                  <th className="px-5 py-2.5 font-medium">ប្រើ</th>
                  <th className="px-5 py-2.5 font-medium">បង្កើត</th>
                  <th className="px-5 py-2.5 text-right font-medium">សកម្មភាព</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {(invites.data || []).map((inv) => (
                  <tr key={inv.id} className="hover:bg-neutral-50">
                    <td className="px-5 py-2.5 text-xs">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          inv.state === "active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-neutral-100 text-neutral-500"
                        }`}
                      >
                        {INVITE_STATE_LABEL[inv.state] || inv.state}
                      </span>
                    </td>
                    <td className="px-5 py-2.5 font-mono text-sm font-semibold tracking-wider text-neutral-800">
                      {inv.code}
                    </td>
                    <td className="max-w-[160px] truncate px-5 py-2.5 text-xs text-neutral-600">{inv.note || "—"}</td>
                    <td className="px-5 py-2.5 text-xs tabular-nums text-neutral-500">
                      {inv.uses}/{inv.max_uses}
                    </td>
                    <td className="px-5 py-2.5 text-xs text-neutral-500">{fmtTime(inv.created_at)}</td>
                    <td className="px-5 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => copy(inv.url)}
                        className="mr-1 rounded-lg px-2.5 py-1 text-xs text-neutral-600 hover:bg-neutral-200 hover:text-black"
                      >
                        ចម្លង
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleInvite(inv)}
                        className="mr-1 rounded-lg px-2.5 py-1 text-xs text-neutral-600 hover:bg-neutral-200 hover:text-black"
                      >
                        {inv.revoked ? "បើកវិញ" : "បង្កាត់"}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeInvite(inv.id)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        លុប
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3">
          <h2 className="text-sm font-semibold">Bot ដែលបានភ្ជាប់ ({bots.data?.length || 0})</h2>
          <button
            type="button"
            onClick={() => bots.reload()}
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-[11px] font-medium text-neutral-700 hover:border-neutral-400"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${bots.loading ? "animate-spin" : ""}`} /> ផ្ទុកឡើងវិញ
          </button>
        </div>
        {bots.loading ? (
          <p className="p-8 text-center text-sm text-neutral-500">កំពុងទាញ...</p>
        ) : (bots.data || []).length === 0 ? (
          <p className="p-8 text-center text-sm text-neutral-500">មិនមាន bot ភ្ជាប់ទេ។</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-[11px] uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Bot</th>
                  <th className="px-5 py-2.5 font-medium">ម្ចាស់</th>
                  <th className="px-5 py-2.5 font-medium">ស្ថានភាព</th>
                  <th className="px-5 py-2.5 font-medium">ភ្ជាប់</th>
                  <th className="px-5 py-2.5 font-medium">ចុងក្រោយ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {(bots.data || []).map((b) => (
                  <tr key={b.id} className="hover:bg-neutral-50">
                    <td className="px-5 py-2.5 text-sm font-medium">
                      {b.bot_username ? "@" + b.bot_username : b.label || "—"}
                    </td>
                    <td className="px-5 py-2.5 text-xs text-neutral-600">
                      {b.owner_username ? "@" + b.owner_username : "—"}
                      {b.owner_user_code ? (
                        <span className="ml-1 font-mono text-[10px] text-neutral-400">{b.owner_user_code}</span>
                      ) : null}
                    </td>
                    <td className="px-5 py-2.5 text-xs">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          b.status === "active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-neutral-100 text-neutral-500"
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-5 py-2.5 text-xs text-neutral-500">{fmtTime(b.created_at)}</td>
                    <td className="px-5 py-2.5 text-xs text-neutral-500">{fmtTime(b.last_seen_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

type ReqRow = {
  id: string;
  kind: string;
  name: string | null;
  contact: string | null;
  telegram: string | null;
  message: string;
  status: string;
  reply: string | null;
  replied_at: string | null;
  replied_by: string | null;
  created_at: string;
};

const REQ_KIND_LABEL: Record<string, string> = {
  request: "ទូទៅ",
  support: "ជំនួយ",
  bot: "bot",
  account: "គណនី",
  other: "ផ្សេងៗ",
};

const REQ_STATUS_LABEL: Record<string, string> = {
  new: "ថ្មី",
  read: "បានអាន",
  replied: "បានឆ្លើយ",
  closed: "បិទ",
};

function RequestsPanel({ flash }: { flash: (m: string) => void }) {
  const [rows, setRows] = useState<ReqRow[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/king/requests", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        flash(data?.error || "Failed to load requests");
        return;
      }
      setRows(data.requests || []);
      setCounts(data.counts || {});
    } finally {
      setLoading(false);
    }
  }, [flash]);

  useEffect(() => {
    void load();
  }, [load]);

  async function mark(row: ReqRow, status: string) {
    setBusy(row.id + status);
    try {
      const res = await fetch("/api/king/requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, status }),
      });
      if (res.ok) {
        await load();
      }
    } finally {
      setBusy("");
    }
  }

  async function sendReply(row: ReqRow) {
    const text = (drafts[row.id] || "").trim();
    if (text.length < 1) {
      flash("សរសេរចម្លើយមុននឹងផ្ញើ");
      return;
    }
    setBusy(row.id + "reply");
    try {
      const res = await fetch("/api/king/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, reply: text }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        flash(data?.error || "ផ្ញើមិនបានទេ");
        return;
      }
      if (data.delivered?.ok) {
        flash("បានឆ្លើយ ហើយបានផ្ញើទៅ Telegram ✅");
      } else {
        flash(
          "បានរក្សាទុកចម្លើយ ប៉ុន្តែផ្ញើទៅ Telegram មិនបាន: " +
            (data.delivered?.error || "មិនស្គាល់មូលហេតុ"),
        );
      }
      setDrafts((d) => ({ ...d, [row.id]: "" }));
      await load();
    } finally {
      setBusy("");
    }
  }

  async function remove(row: ReqRow) {
    if (!window.confirm("លុបពាក្យសុំនេះ?")) return;
    setBusy(row.id + "del");
    try {
      const res = await fetch(`/api/king/requests?id=${encodeURIComponent(row.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        flash("បានលុប");
        await load();
      }
    } finally {
      setBusy("");
    }
  }

  const shown = rows.filter((r) => (filter === "all" ? true : r.status === filter));

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-neutral-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">ពាក្យសុំពី form (សាធារណៈ)</h2>
            <p className="mt-1 text-xs text-neutral-500">
              អ្នកណាក៏អាចបំពេញបានតាម{" "}
              <a href="/request" target="_blank" rel="noreferrer" className="underline">
                /request
              </a>{" "}
             ។ ចម្លើយរបស់អ្នកនឹងផ្ញើទៅគេតាម Telegram។
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 text-[11px]">
              {["all", "new", "read", "replied", "closed"].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`rounded-lg px-2 py-1 font-medium ${
                    filter === f
                      ? "bg-neutral-900 text-white"
                      : "border border-neutral-200 text-neutral-600"
                  }`}
                >
                  {f === "all" ? "ទាំងអស់" : REQ_STATUS_LABEL[f] || f}
                  {f !== "all" && counts[f] ? ` (${counts[f]})` : ""}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void load()}
              className="rounded-lg border border-neutral-200 px-2.5 py-1.5 text-[11px] font-medium"
            >
              {loading ? "..." : "ផ្ទុកឡើងវិញ"}
            </button>
          </div>
        </div>
      </div>

      {shown.length === 0 && !loading && (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 p-8 text-center text-xs text-neutral-500">
          មិនទាន់មានពាក្យសុំនៅឡើយទេ។ ចែករំលែកតំណ /request ឲ្យគេបំពេញ។
        </div>
      )}

      {shown.map((row) => {
        const open = openId === row.id;
        const tg = row.telegram || "";
        return (
          <div
            key={row.id}
            className={`rounded-2xl border bg-white p-4 ${
              row.status === "new" ? "border-amber-300" : "border-neutral-200"
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setOpenId(open ? null : row.id);
                if (!open && row.status === "new") void mark(row, "read");
              }}
              className="flex w-full items-start justify-between gap-3 text-left"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold text-neutral-700">
                    {REQ_KIND_LABEL[row.kind] || row.kind}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      row.status === "new"
                        ? "bg-amber-100 text-amber-800"
                        : row.status === "replied"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-neutral-100 text-neutral-600"
                    }`}
                  >
                    {REQ_STATUS_LABEL[row.status] || row.status}
                  </span>
                  {tg ? (
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 font-mono text-[10px] text-sky-700">
                      TG {tg}
                    </span>
                  ) : (
                    <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] text-red-600">
                      គ្មាន Telegram
                    </span>
                  )}
                </div>
                <p className="mt-1.5 truncate text-sm font-medium">
                  {row.name || "(គ្មានឈ្មោះ)"}
                  {row.contact ? ` · ${row.contact}` : ""}
                </p>
                <p className="mt-0.5 line-clamp-2 text-xs text-neutral-600">{row.message}</p>
              </div>
              <span className="shrink-0 text-[10px] text-neutral-400">
                {new Date(row.created_at).toLocaleString()}
              </span>
            </button>

            {open && (
              <div className="mt-4 space-y-3 border-t border-neutral-100 pt-4">
                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                    ពាក្យសុំ
                  </p>
                  <p className="whitespace-pre-wrap rounded-xl bg-neutral-50 p-3 text-xs text-neutral-800">
                    {row.message}
                  </p>
                </div>

                {row.reply && (
                  <div>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                      ចម្លើយដែលបានផ្ញើ
                    </p>
                    <p className="whitespace-pre-wrap rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
                      {row.reply}
                    </p>
                    {row.replied_at && (
                      <p className="mt-1 text-[10px] text-neutral-400">
                        {new Date(row.replied_at).toLocaleString()}
                        {row.replied_by ? ` · ${row.replied_by}` : ""}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-neutral-700">
                    សរសេរចម្លើយ → ផ្ញើទៅ Telegram
                  </label>
                  <textarea
                    rows={3}
                    value={drafts[row.id] || ""}
                    onChange={(e) =>
                      setDrafts((d) => ({ ...d, [row.id]: e.target.value }))
                    }
                    placeholder="អ្វីដែលអ្នកចង់ឆ្លើយតបទៅគេ..."
                    className="w-full resize-y rounded-xl border border-neutral-200 px-3 py-2 text-xs outline-none focus:border-black"
                  />
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy === row.id + "reply" || !tg}
                      onClick={() => void sendReply(row)}
                      className="rounded-xl bg-black px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {busy === row.id + "reply" ? "កំពុងផ្ញើ..." : "ផ្ញើចម្លើយ"}
                    </button>
                    {row.status !== "closed" && (
                      <button
                        type="button"
                        disabled={busy === row.id + "closed"}
                        onClick={() => void mark(row, "closed")}
                        className="rounded-xl border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-700"
                      >
                        បិទ
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy === row.id + "del"}
                      onClick={() => void remove(row)}
                      className="rounded-xl border border-red-200 px-3 py-2 text-xs font-medium text-red-600"
                    >
                      លុប
                    </button>
                    {!tg && (
                      <span className="text-[11px] text-neutral-500">
                        គ្មាន Telegram — ប្រើ {row.contact || "ទំនាក់ទំនងខាងលើ"}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
