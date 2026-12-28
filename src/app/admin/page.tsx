"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Database, Lock, MessageSquare, RefreshCw, Trash2, BookOpen } from "lucide-react";
import { TraLogo } from "@/components/TraLogo";
import { supabase } from "@/lib/supabase";

interface SessionRow {
  id: string;
  title: string;
  model: string;
  messages: unknown[];
  updated_at: number;
}

const ADMIN_PASS = "Sopheaktra170129";

export default function AdminDashboard() {
  const [unlocked, setUnlocked] = useState(false);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [khmerWordsCount, setKhmerWordsCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window !== "undefined" && sessionStorage.getItem("tra_admin_ok") === "1") {
      setUnlocked(true);
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASS) {
      setUnlocked(true);
      setAuthError("");
      sessionStorage.setItem("tra_admin_ok", "1");
    } else {
      setAuthError("លេខសម្ងាត់មិនត្រឹមត្រូវទេ!");
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [{ data: sessionData }, { count: wordsCount }] = await Promise.all([
        supabase
          .from("chat_sessions")
          .select("id, title, model, messages, updated_at")
          .order("updated_at", { ascending: false })
          .limit(50),
        supabase.from("khmer_words").select("*", { count: "exact", head: true }),
      ]);
      setSessions((sessionData as SessionRow[]) || []);
      setKhmerWordsCount(wordsCount || 0);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (unlocked) loadData();
  }, [unlocked]);

  if (!unlocked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white px-4 text-black">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-6 shadow-xs"
        >
          <div className="mb-5 flex flex-col items-center text-center">
            <TraLogo size={48} className="mb-3" />
            <h1 className="text-lg font-bold">Dopie Admin</h1>
            <p className="mt-1 text-xs text-neutral-500">សូមបញ្ចូលលេខសម្ងាត់ដើម្បីចូលគ្រប់គ្រង</p>
          </div>

          <div className="space-y-3">
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="លេខសម្ងាត់ Admin..."
                className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-black"
                autoFocus
              />
            </div>

            {authError && <p className="text-xs text-red-600">{authError}</p>}

            <button
              type="submit"
              className="w-full rounded-xl bg-black py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
            >
              ចូលប្រើប្រាស់
            </button>
          </div>

          <div className="mt-4 text-center">
            <Link href="/" className="text-xs text-neutral-500 hover:text-black">
              ← ត្រឡប់ទៅកាន់ Chat
            </Link>
          </div>
        </form>
      </div>
    );
  }

  const handleDelete = async (id: string) => {
    await supabase.from("chat_sessions").delete().eq("id", id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div className="min-h-screen bg-white text-black">
      <header className="border-b border-neutral-200 px-4 py-3.5 md:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-3">
            <TraLogo size={32} />
            <div>
              <h1 className="text-base font-bold tracking-tight">Dopie Admin</h1>
              <p className="text-xs text-neutral-500">ផ្ទាំងគ្រប់គ្រងទិន្នន័យ Supabase</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3 py-1.5 text-xs font-medium hover:bg-neutral-100"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>ធ្វើបច្ចុប្បន្នភាព</span>
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>ទៅកាន់ Chat</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 md:px-8">
        {/* Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-neutral-200 p-5">
            <div className="flex items-center justify-between text-neutral-500">
              <span className="text-xs font-medium">ការសន្ទនាសរុប</span>
              <MessageSquare className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-bold">{sessions.length}</p>
          </div>

          <div className="rounded-2xl border border-neutral-200 p-5">
            <div className="flex items-center justify-between text-neutral-500">
              <span className="text-xs font-medium">ពាក្យខ្មែរ (Supabase)</span>
              <BookOpen className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-bold">{khmerWordsCount.toLocaleString()}</p>
          </div>

          <div className="rounded-2xl border border-neutral-200 p-5">
            <div className="flex items-center justify-between text-neutral-500">
              <span className="text-xs font-medium">ស្ថានភាពប្រព័ន្ធ</span>
              <Database className="h-4 w-4" />
            </div>
            <p className="mt-2 text-sm font-semibold text-black">ដំណើរការធម្មតា (Online)</p>
          </div>
        </div>

        {/* Sessions Table */}
        <div className="overflow-hidden rounded-2xl border border-neutral-200">
          <div className="border-b border-neutral-200 bg-neutral-50 px-5 py-3">
            <h2 className="text-sm font-semibold">ប្រវត្តិសន្ទនាថ្មីៗ (Chat Sessions)</h2>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-neutral-500">កំពុងទាញទិន្នន័យ...</div>
          ) : sessions.length === 0 ? (
            <div className="p-8 text-center text-sm text-neutral-500">
              មិនទាន់មានទិន្នន័យសន្ទនានៅក្នុង Supabase ទេ។
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 bg-neutral-50/50 text-xs text-neutral-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">ចំណងជើង</th>
                    <th className="px-5 py-3 font-medium">ចំនួនសារ</th>
                    <th className="px-5 py-3 font-medium">កាលបរិច្ឆេទ</th>
                    <th className="px-5 py-3 text-right font-medium">សកម្មភាព</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {sessions.map((s) => (
                    <tr key={s.id} className="hover:bg-neutral-50">
                      <td className="max-w-[240px] truncate px-5 py-3 font-medium">
                        {s.title}
                      </td>
                      <td className="px-5 py-3 text-neutral-600">
                        {Array.isArray(s.messages) ? s.messages.length : 0}
                      </td>
                      <td className="px-5 py-3 text-neutral-500">
                        {new Date(s.updated_at).toLocaleString()}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(s.id)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-neutral-500 hover:bg-neutral-200 hover:text-black"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>លុប</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
