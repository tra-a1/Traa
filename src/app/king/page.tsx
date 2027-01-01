"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Crown, LockKeyhole } from "lucide-react";
import { TraLogo } from "@/components/TraLogo";
import { Button, inputCx } from "./_ui";
import { KingShell, metadataFor, type KTab } from "./_shell";
import { Overview } from "./_overview";
import {
  BotsPanel,
  EverythingPanel,
  KeysPanel,
  LogsPanel,
  McpPanel,
  MemoriesPanel,
  RequestsPanel,
  SessionsPanel,
  UsersPanel,
  WordsPanel,
} from "./_panels";

export default function KingPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [who, setWho] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [busy, setBusy] = useState(false);

  const [tab, setTab] = useState<KTab>("overview");
  const [badges, setBadges] = useState<Partial<Record<KTab, number>>>({});
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState("");
  const [mounted, setMounted] = useState(false);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2800);
  }, []);

  // Gate: only a signed-in admin may see the panel.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        if (!alive) return;
        const admin = res.ok && data?.user?.role === "admin";
        setIsAdmin(admin);
        if (admin) setWho(data?.user?.username || data?.user?.name || "");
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

  useEffect(() => setMounted(true), []);

  const loadBadges = useCallback(async () => {
    try {
      const res = await fetch("/api/king/requests", { cache: "no-store" });
      if (!res.ok) return;
      const d = await res.json();
      const n = (d?.requests || []).filter((r: { status: string }) => r.status === "new").length;
      setBadges((b) => ({ ...b, requests: n }));
    } catch {
      /* silent */
    }
  }, []);

  useEffect(() => {
    if (isAdmin) void loadBadges();
  }, [isAdmin, loadBadges]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: identifier, password }),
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
      setWho(data?.user?.username || data?.user?.name || "");
      setPassword("");
    } catch {
      setAuthError("បណ្តាញមានបញ្ហា។ សូមព្យាយាមម្តងទៀត។");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setIsAdmin(false);
    setWho("");
    router.push("/");
  }

  if (checking) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-neutral-50">
        <TraLogo size={36} />
        <p className="text-xs text-neutral-500">កំពុងពិនិត្យសិទ្ធិ...</p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-neutral-50 px-4">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[560px] -translate-x-1/2 rounded-full bg-amber-100/60 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-72 w-[420px] rounded-full bg-sky-100/50 blur-3xl" />

        <form
          onSubmit={handleLogin}
          className="relative w-full max-w-sm rounded-3xl border border-neutral-200/80 bg-white p-7 shadow-[0_8px_40px_rgba(16,24,40,0.06)] sm:max-w-md sm:p-9"
        >
          <div className="mb-6 flex flex-col items-center text-center">
            <TraLogo size={38} />
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-3 py-1 text-[11px] font-semibold text-white">
              <Crown className="h-3 w-3 text-amber-400" />
              King Control
            </div>
            <p className="mt-2 text-xs leading-relaxed text-neutral-500 md:text-[13px]">
              ផ្ទាំងគ្រប់គ្រងគ្រប់អ្វីៗ — សម្រាប់ admin ប៉ុណ្ណោះ
            </p>
          </div>

          <div className="space-y-3 md:space-y-4">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-700 md:text-xs">Username</label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="sopheaktrahaha"
                autoComplete="username"
                autoFocus
                className={inputCx}
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-neutral-700 md:text-xs">លេខសម្ងាត់</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className={inputCx}
              />
            </div>
            {authError && (
              <p className="flex items-start gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700">
                <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {authError}
              </p>
            )}
            <Button type="submit" variant="primary" disabled={busy} className="w-full py-2.5">
              {busy ? "កំពុងចូល..." : "ចូលប្រើប្រាស់"}
            </Button>
          </div>

          <div className="mt-5 text-center">
            <Link href="/" className="text-[11px] text-neutral-500 hover:text-neutral-900">
              ← ត្រឡប់ទៅ Chat
            </Link>
          </div>
        </form>
      </div>
    );
  }

  const meta = metadataFor(tab);
  const refresh = async () => {
    setRefreshing(true);
    setRefreshKey((k) => k + 1);
    try {
      await loadBadges();
    } finally {
      window.setTimeout(() => setRefreshing(false), 500);
    }
  };

  return (
    <KingShell
      tab={tab}
      onTab={setTab}
      userName={who}
      loading={refreshing}
      onRefresh={refresh}
      onLogout={handleLogout}
      badges={badges}
    >
      <div key={`${tab}-${refreshKey}`}>
        {tab === "overview" && (
          <Overview onTab={setTab} onBadges={(b) => setBadges((prev) => ({ ...prev, ...b }))} />
        )}
        {tab === "everything" && <EverythingPanel flash={flash} />}
        {tab === "users" && <UsersPanel flash={flash} />}
        {tab === "keys" && <KeysPanel flash={flash} />}
        {tab === "sessions" && <SessionsPanel flash={flash} />}
        {tab === "logs" && <LogsPanel />}
        {tab === "memories" && <MemoriesPanel flash={flash} />}
        {tab === "mcp" && <McpPanel flash={flash} />}
        {tab === "words" && <WordsPanel flash={flash} />}
        {tab === "requests" && <RequestsPanel flash={flash} />}
        {tab === "bots" && <BotsPanel flash={flash} />}
      </div>

      <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 pt-5 text-[11px] text-neutral-400">
        <span>
          {meta?.label} · ផ្ទាំងគ្រប់គ្រង admin
          {mounted ? ` · ${new Date().getFullYear()}` : ""}
        </span>
        <span className="flex items-center gap-3">
          <Link href="/platform" className="hover:text-neutral-700">
            DOPIE Platform ↗
          </Link>
          <Link href="/" className="hover:text-neutral-700">
            ← ត្រឡប់ទៅ Chat
          </Link>
        </span>
      </footer>

      {toast && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-[100] -translate-x-1/2 rounded-xl bg-neutral-900 px-4 py-2 text-xs font-medium text-white shadow-xl">
          {toast}
        </div>
      )}
    </KingShell>
  );
}
