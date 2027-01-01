"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Bot,
  BookOpen,
  Crown,
  Cpu,
  Database,
  Inbox,
  Key,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  MessageSquare,
  RefreshCw,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { TraLogo } from "@/components/TraLogo";
import { Button } from "./_ui";

export type KTab =
  | "overview"
  | "everything"
  | "users"
  | "keys"
  | "sessions"
  | "logs"
  | "memories"
  | "mcp"
  | "words"
  | "requests"
  | "bots";

type NavItem = {
  id: KTab;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
};

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "ទូទៅ",
    items: [
      {
        id: "overview",
        label: "ទិដ្ឋភាពទូទៅ",
        desc: "សង្ខេបស្ថិតិទាំងអស់ និង log ថ្មីៗ",
        icon: LayoutDashboard,
      },
      {
        id: "everything",
        label: "អ្វីៗទាំងអស់",
        desc: "រាល់សកម្មភាពទាំងអស់នៅកន្លែងតែមួយ",
        icon: ListChecks,
      },
    ],
  },
  {
    label: "គណនី & សុវត្ថិភាព",
    items: [
      { id: "users", label: "អ្នកប្រើ", desc: "បង្កើត កែ បិទ/បើក និងលុបគណនី", icon: Users },
      { id: "keys", label: "API Keys", desc: "គ្រប់គ្រង key សម្រាប់ហៅ API", icon: Key },
      { id: "sessions", label: "Sessions", desc: "ប្រវត្តិសន្ទនារបស់អ្នកប្រើ", icon: MessageSquare },
    ],
  },
  {
    label: "ទិន្នន័យ",
    items: [
      { id: "logs", label: "Logs", desc: "រាល់ការហៅ API និងលទ្ធផល", icon: Activity },
      { id: "memories", label: "Memory", desc: "អ្វីដែល DOPIE ចងចាំអំពីអ្នកប្រើ", icon: Database },
      { id: "mcp", label: "MCP", desc: "ម៉ាស៊ីនបម្រើ MCP ដែលបានភ្ជាប់", icon: Cpu },
      { id: "words", label: "ពាក្យខ្មែរ", desc: "វចនានុក្រមពាក្យខ្មែរ", icon: BookOpen },
    ],
  },
  {
    label: "Telegram",
    items: [
      { id: "requests", label: "ពាក្យសុំ", desc: "ពាក្យសុំពី form សាធារណៈ — ឆ្លើយតបតាម Telegram", icon: Inbox },
      { id: "bots", label: "Telegram Bots", desc: "បង្កើត code ភ្ជាប់ bot និងមើល bot ទាំងអស់", icon: Bot },
    ],
  },
];

export const ALL_NAV: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

export function metadataFor(tab: KTab): NavItem {
  return ALL_NAV.find((i) => i.id === tab) || ALL_NAV[0];
}

function NavList({
  tab,
  onPick,
  badges,
}: {
  tab: KTab;
  onPick: (t: KTab) => void;
  badges?: Partial<Record<KTab, number>>;
}) {
  return (
    <nav className="space-y-5 px-3 py-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.items.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              const badge = badges?.[id];
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onPick(id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium transition ${
                      active
                        ? "bg-neutral-900 text-white shadow-sm"
                        : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? "text-white" : "text-neutral-400"}`} />
                    <span className="flex-1 truncate">{label}</span>
                    {typeof badge === "number" && badge > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                          active ? "bg-white/20 text-white" : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function KingShell({
  tab,
  onTab,
  userName,
  loading,
  onRefresh,
  onLogout,
  badges,
  children,
}: {
  tab: KTab;
  onTab: (t: KTab) => void;
  userName?: string;
  loading?: boolean;
  onRefresh?: () => void;
  onLogout: () => void;
  badges?: Partial<Record<KTab, number>>;
  children: React.ReactNode;
}) {
  const [drawer, setDrawer] = useState(false);
  // Desktop zoom: people asked to be able to bring the panel closer without
  // changing the browser's zoom level (which would shrink the sidebar too).
  const [zoom, setZoom] = useState(1);
  const mainRef = useRef<HTMLDivElement | null>(null);
  const meta = metadataFor(tab);

  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    // `zoom` is supported in Chromium/Safari/Firefox; keep a CSS fallback too.
    (el.style as CSSStyleDeclaration & { zoom?: string }).zoom = String(zoom);
  }, [zoom]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setDrawer(false);
  }, [tab]);

  const pick = (t: KTab) => {
    onTab(t);
    setDrawer(false);
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-neutral-200 bg-white md:flex">
        <div className="flex items-center gap-2.5 border-b border-neutral-100 px-5 py-4">
          <TraLogo size={30} />
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-bold tracking-tight">
              King Control
              <Crown className="h-3.5 w-3.5 text-amber-500" />
            </p>
            <p className="truncate text-[10px] text-neutral-400">ផ្ទាំងគ្រប់គ្រង admin</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <NavList tab={tab} onPick={pick} badges={badges} />
        </div>

        <div className="border-t border-neutral-100 p-3">
          {userName && (
            <p className="mb-2 truncate rounded-lg bg-neutral-50 px-2.5 py-1.5 text-[11px] text-neutral-500">
              ចូលជា <span className="font-semibold text-neutral-800">{userName}</span>
            </p>
          )}
          <div className="flex gap-2">
            {onRefresh && (
              <Button size="sm" className="flex-1" onClick={onRefresh} disabled={loading}>
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                ធ្វើបច្ចុប្បន្នភាព
              </Button>
            )}
            <Button size="sm" variant="primary" className="flex-1" onClick={onLogout}>
              <LogOut className="h-3.5 w-3.5" />
              ចាកចេញ
            </Button>
          </div>
        </div>
      </aside>

      {/* mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="បិទ menu"
            onClick={() => setDrawer(false)}
            className="absolute inset-0 bg-black/30 backdrop-blur-[2px]"
          />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <TraLogo size={28} />
                <p className="flex items-center gap-1.5 text-sm font-bold tracking-tight">
                  King Control
                  <Crown className="h-3.5 w-3.5 text-amber-500" />
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawer(false)}
                className="grid h-8 w-8 place-items-center rounded-lg text-neutral-500 hover:bg-neutral-100"
                aria-label="បិទ"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <NavList tab={tab} onPick={pick} badges={badges} />
            </div>
            <div className="flex gap-2 border-t border-neutral-100 p-3">
              {onRefresh && (
                <Button size="sm" className="flex-1" onClick={onRefresh} disabled={loading}>
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                  ធ្វើបច្ចុប្បន្នភាព
                </Button>
              )}
              <Button size="sm" variant="primary" className="flex-1" onClick={onLogout}>
                <LogOut className="h-3.5 w-3.5" />
                ចាកចេញ
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* main */}
      <div className="md:pl-64">
        <header className="sticky top-0 z-30 border-b border-neutral-200/80 bg-white/85 backdrop-blur">
          <div className="mx-auto flex max-w-[1600px] items-center gap-3 px-4 py-3 md:px-6">
            <button
              type="button"
              onClick={() => setDrawer(true)}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-neutral-200 text-neutral-600 md:hidden"
              aria-label="បើក menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[15px] font-bold tracking-tight text-neutral-900">
                {meta?.label}
              </h1>
              <p className="truncate text-[11px] text-neutral-500">{meta?.desc}</p>
            </div>
            <div
              className="hidden shrink-0 items-center rounded-xl border border-neutral-200 bg-neutral-50 p-0.5 sm:flex"
              role="group"
              aria-label="Zoom"
            >
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.8, Math.round((z - 0.1) * 100) / 100))}
                disabled={zoom <= 0.8}
                className="grid h-6 w-6 place-items-center rounded-lg text-neutral-600 transition hover:bg-white disabled:opacity-40"
                title="Zoom out"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="min-w-[42px] px-1 text-[11px] font-semibold tabular-nums text-neutral-700"
                title="Reset zoom"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.5, Math.round((z + 0.1) * 100) / 100))}
                disabled={zoom >= 1.5}
                className="grid h-6 w-6 place-items-center rounded-lg text-neutral-600 transition hover:bg-white disabled:opacity-40"
                title="Zoom in"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
            <Link
              href="/platform"
              target="_blank"
              className="hidden shrink-0 rounded-xl border border-neutral-200 px-3 py-1.5 text-[11px] font-medium text-neutral-600 hover:bg-neutral-50 md:inline-flex"
            >
              Platform ↗
            </Link>
            <Link
              href="/"
              className="hidden shrink-0 rounded-xl border border-neutral-200 px-3 py-1.5 text-[11px] font-medium text-neutral-600 hover:bg-neutral-50 sm:inline-flex"
            >
              ← ទៅ Chat
            </Link>
            {onRefresh && (
              <Button size="sm" onClick={onRefresh} disabled={loading} className="shrink-0">
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">ធ្វើបច្ចុប្បន្នភាព</span>
              </Button>
            )}
          </div>
        </header>

        <main ref={mainRef} className="mx-auto max-w-[1600px] px-4 py-6 md:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
