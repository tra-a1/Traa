"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Bot,
  BookOpen,
  Cpu,
  Inbox,
  Key,
  MessageSquare,
  ShieldAlert,
  Users,
} from "lucide-react";
import { Badge, Button, Card, Empty, Loading, PageHead, StatCard, Table, TD, THead } from "./_ui";
import type { KTab } from "./_shell";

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

interface OpenRequest {
  id: string;
  name: string | null;
  telegram: string | null;
  message: string;
  status: string;
  created_at: string;
}

function fmt(ts: string | number | null | undefined) {
  if (!ts) return "—";
  const d = new Date(String(ts));
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
}

function relTime(ts: string | number | null | undefined) {
  if (!ts) return "—";
  const d = new Date(String(ts)).getTime();
  if (Number.isNaN(d)) return "—";
  const diff = Date.now() - d;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "ឥឡូវនេះ";
  if (mins < 60) return `${mins} នាទីមុន`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} ម៉ោងមុន`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} ថ្ងៃមុន`;
  return new Date(d).toLocaleDateString();
}

/** 14-day bar chart of API logs, bucketed by calendar day. */
function LogsSpark({ logs }: { logs: RecentLog[] }) {
  const days = 14;
  const buckets: { label: string; count: number; ok: number }[] = [];
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    buckets.push({
      label: `${d.getDate()}/${d.getMonth() + 1}`,
      count: 0,
      ok: 0,
    });
  }
  const start = now.getTime() - (days - 1) * 86400000;
  for (const l of logs) {
    const t = new Date(l.created_at).getTime();
    if (Number.isNaN(t) || t < start) continue;
    const idx = Math.min(days - 1, Math.floor((t - start) / 86400000));
    buckets[idx].count += 1;
    if (l.status_code >= 200 && l.status_code < 400) buckets[idx].ok += 1;
  }
  const max = Math.max(1, ...buckets.map((b) => b.count));

  return (
    <div className="flex h-36 items-end gap-1.5 px-5 pt-4">
      {buckets.map((b, i) => {
        const h = Math.max(3, Math.round((b.count / max) * 100));
        return (
          <div key={i} className="group flex flex-1 flex-col items-center justify-end gap-1.5">
            <span className="text-[9px] tabular-nums text-neutral-400 opacity-0 transition group-hover:opacity-100">
              {b.count}
            </span>
            <div
              className={`w-full rounded-t-md transition ${
                b.count === 0 ? "bg-neutral-100" : "bg-neutral-900 group-hover:bg-neutral-700"
              }`}
              style={{ height: `${h}%` }}
              title={`${b.label}: ${b.count} log`}
            />
            <span className="text-[9px] text-neutral-400">{b.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function Overview({
  onTab,
  onBadges,
}: {
  onTab: (t: KTab) => void;
  onBadges?: (b: Partial<Record<KTab, number>>) => void;
}) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [logs, setLogs] = useState<RecentLog[]>([]);
  const [open, setOpen] = useState<OpenRequest[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  // keep the newest callback in a ref so the loader's identity stays stable
  const badgeCb = useRef(onBadges);
  badgeCb.current = onBadges;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, rq] = await Promise.all([
        fetch("/api/king/overview", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/king/requests", { cache: "no-store" })
          .then((r) => r.json())
          .catch(() => ({})),
      ]);
      setStats(ov?.stats || null);
      setLogs(ov?.recentLogs || []);
      const rows: OpenRequest[] = rq?.requests || [];
      setCounts(rq?.counts || {});
      setOpen(rows.filter((r) => r.status === "new").slice(0, 5));
      const newCount = rows.filter((r) => r.status === "new").length;
      badgeCb.current?.({ requests: newCount });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const totalLogs = stats?.logs ?? 0;
  const okRate = (() => {
    if (!logs.length) return null;
    const ok = logs.filter((l) => l.status_code >= 200 && l.status_code < 400).length;
    return Math.round((ok / logs.length) * 100);
  })();

  if (loading && !stats) return <Loading />;

  return (
    <div className="space-y-5">
      <PageHead
        title="ទិដ្ឋភាពទូទៅ"
        desc="សង្ខេបស្ថានភាព DOPIE ទាំងអស់នៅកន្លែងតែមួយ — អ្នកប្រើ, API keys, sessions, logs និងពាក្យសុំថ្មីៗ។"
        action={
          <Link
            href="/request"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
          >
            បើក form សាធារណៈ
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      {/* primary row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="អ្នកប្រើ"
          value={stats?.users ?? "—"}
          hint={`${stats?.activeUsers ?? 0} សកម្ម · ${stats?.admins ?? 0} admin`}
          icon={<Users className="h-4 w-4" />}
          tone="sky"
          onClick={() => onTab("users")}
        />
        <StatCard
          label="API Keys"
          value={stats?.keys ?? "—"}
          hint={`${stats?.activeKeys ?? 0} កំពុងប្រើ`}
          icon={<Key className="h-4 w-4" />}
          tone="amber"
          onClick={() => onTab("keys")}
        />
        <StatCard
          label="Sessions"
          value={stats?.sessions ?? "—"}
          hint={`${stats?.memories ?? 0} memory`}
          icon={<MessageSquare className="h-4 w-4" />}
          tone="emerald"
          onClick={() => onTab("sessions")}
        />
        <StatCard
          label="API Logs"
          value={stats?.logs ?? "—"}
          hint={okRate === null ? "មិនទាន់មាន log" : `${okRate}% ជោគជ័យ (log ថ្មីៗ)`}
          icon={<Activity className="h-4 w-4" />}
          tone="violet"
          onClick={() => onTab("logs")}
        />
      </div>

      {/* secondary row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Telegram Bots"
          value={stats?.telegramBots ?? "—"}
          hint="bot ដែលបានភ្ជាប់"
          icon={<Bot className="h-4 w-4" />}
          tone="sky"
          onClick={() => onTab("bots")}
        />
        <StatCard
          label="ពាក្យសុំថ្មី"
          value={(counts.new ?? 0) + (counts.read ?? 0)}
          hint={`${counts.replied ?? 0} បានឆ្លើយ · ${counts.closed ?? 0} បិទ`}
          icon={<Inbox className="h-4 w-4" />}
          tone={counts.new ? "amber" : "neutral"}
          onClick={() => onTab("requests")}
        />
        <StatCard
          label="MCP Servers"
          value={stats?.mcpServers ?? "—"}
          hint="កម្មវិធីភ្ជាប់បន្ថែម"
          icon={<Cpu className="h-4 w-4" />}
          tone="violet"
          onClick={() => onTab("mcp")}
        />
        <StatCard
          label="ពាក្យខ្មែរ"
          value={stats?.khmerWords ?? "—"}
          hint="ក្នុងវចនានុក្រម"
          icon={<BookOpen className="h-4 w-4" />}
          tone="emerald"
          onClick={() => onTab("words")}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* chart */}
        <Card
          className="lg:col-span-2"
          title="Log ក្នុង ១៤ ថ្ងៃ"
          desc={`សរុប ${totalLogs} log — ក្រាហ្វបង្ហាញតែ log ចុងក្រោយបំផុតប៉ុណ្ណោះ`}
        >
          {logs.length === 0 ? (
            <Empty icon={<Activity className="h-5 w-5" />} title="មិនទាន់មាន log" />
          ) : (
            <>
              <LogsSpark logs={logs} />
              <div className="flex items-center justify-between px-5 pb-4 pt-2 text-[11px] text-neutral-400">
                <span>១៤ ថ្ងៃចុងក្រោយ</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2 rounded-sm bg-neutral-900" /> ចំនួន log
                </span>
              </div>
            </>
          )}
        </Card>

        {/* open requests */}
        <Card
          className="lg:col-span-3"
          title="ពាក្យសុំថ្មីៗ"
          desc="មកពី form សាធារណៈ — ចុចដើម្បីមើល និងឆ្លើយតប"
          action={
            <Button size="sm" onClick={() => onTab("requests")}>
              មើលទាំងអស់
            </Button>
          }
        >
          {open.length === 0 ? (
            <Empty
              icon={<Inbox className="h-5 w-5" />}
              title="គ្មានពាក្យសុំថ្មី"
              desc="ពាក្យសុំដែលគេបំពេញក្នុង /request នឹងបង្ហាញនៅទីនេះ។"
            />
          ) : (
            <ul className="divide-y divide-neutral-50">
              {open.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => onTab("requests")}
                    className="flex w-full items-start gap-3 px-5 py-3 text-left transition hover:bg-neutral-50/70"
                  >
                    <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-700">
                      <Inbox className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[13px] font-medium text-neutral-900">
                          {r.name || "(គ្មានឈ្មោះ)"}
                        </span>
                        {r.telegram ? (
                          <Badge tone="sky">TG {r.telegram}</Badge>
                        ) : (
                          <Badge tone="red">គ្មាន Telegram</Badge>
                        )}
                        <span className="ml-auto shrink-0 text-[10px] text-neutral-400">
                          {relTime(r.created_at)}
                        </span>
                      </span>
                      <span className="mt-0.5 line-clamp-1 block text-xs text-neutral-500">
                        {r.message}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* recent logs */}
      <Card
        title="API Log ថ្មីៗ"
        desc="៨ ចុងក្រោយគត់"
        action={
          <Button size="sm" onClick={() => onTab("logs")}>
            មើលទាំងអស់
          </Button>
        }
      >
        {logs.length === 0 ? (
          <Empty icon={<ShieldAlert className="h-5 w-5" />} title="មិនទាន់មាន log" />
        ) : (
          <Table>
            <THead cols={["ពេលវេលា", "Method", "Endpoint", "Status", "ms", "អ្នកប្រើ"]} />
            <tbody>
              {logs.map((l) => {
                const ok = l.status_code >= 200 && l.status_code < 400;
                return (
                  <tr key={l.id} className="border-b border-neutral-50 last:border-0 hover:bg-neutral-50/60">
                    <TD className="whitespace-nowrap text-neutral-500">{fmt(l.created_at)}</TD>
                    <TD className="font-medium text-neutral-800">{l.method}</TD>
                    <TD className="max-w-[220px] truncate font-mono text-[11px]">{l.endpoint}</TD>
                    <TD>
                      <Badge tone={ok ? "emerald" : "red"}>{l.status_code}</Badge>
                    </TD>
                    <TD className="tabular-nums text-neutral-500">{l.latency_ms}</TD>
                    <TD className="text-neutral-500">{l.user_email || "—"}</TD>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}

