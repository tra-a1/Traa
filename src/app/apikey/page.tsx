"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Key, ShieldCheck, Terminal } from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [newCode, setNewCode] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "login" ? { username, password } : { name, username, email, password }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed");
        return;
      }
      // New accounts get an auto-generated ID (D-0007); show it once, then go in.
      const code = data?.user?.user_code;
      if (mode === "signup" && code) {
        setNewCode(String(code));
        window.setTimeout(() => router.push("/apikey/dashboard"), 1800);
        return;
      }
      router.push("/apikey/dashboard");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <header className="border-b border-neutral-200 px-4 py-4 md:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#D97757] text-sm font-bold text-white">
              T
            </span>
            <span className="text-base font-bold tracking-tight">TRA API Studio</span>
          </div>
          <nav className="flex items-center gap-4 text-sm font-medium text-neutral-600">
            <Link href="/" className="rounded-lg bg-black px-2.5 py-1 text-xs font-medium text-white hover:bg-neutral-800">Back to DOPIE</Link>
            <Link href="/apikey/docs" className="hover:text-black">
              Docs
            </Link>
            <Link href="/apikey/playground" className="hover:text-black">
              Playground
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-4 py-12 md:grid-cols-2 md:items-center md:px-8 md:py-20">
        <div className="space-y-6">
          <span className="inline-block rounded-full bg-[#D97757]/10 px-3 py-1 text-xs font-semibold text-[#D97757]">
            TRA Developer Platform
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-black sm:text-5xl">
            Build, test, and monitor your APIs in one place.
          </h1>
          <p className="text-base leading-relaxed text-neutral-600">
            Generate SHA-256 hashed API keys, enforce per-minute rate limits, inspect live request logs, and test endpoints in the interactive playground.
          </p>
          <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
            <div className="rounded-xl border border-neutral-200 p-3.5">
              <Key className="mb-2 h-4 w-4 text-[#D97757]" />
              <p className="text-xs font-semibold">Hashed Keys</p>
            </div>
            <div className="rounded-xl border border-neutral-200 p-3.5">
              <Terminal className="mb-2 h-4 w-4 text-[#D97757]" />
              <p className="text-xs font-semibold">Live Playground</p>
            </div>
            <div className="rounded-xl border border-neutral-200 p-3.5">
              <ShieldCheck className="mb-2 h-4 w-4 text-[#D97757]" />
              <p className="text-xs font-semibold">Rate Limiting</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="mb-6 flex rounded-xl bg-neutral-100 p-1">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
                mode === "login" ? "bg-white text-black shadow-xs" : "text-neutral-600"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
                mode === "signup" ? "bg-white text-black shadow-xs" : "text-neutral-600"
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-700">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sopheaktra Yorn"
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D97757]"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-700">Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="sopheaktra"
                autoComplete="username"
                className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D97757]"
              />
            </div>
            {mode === "signup" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-700">
                  Email <span className="text-neutral-400">(optional)</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@tra.dev"
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D97757]"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-700">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#D97757]"
              />
            </div>

            {error && <p className="text-xs font-medium text-red-600">{error}</p>}

            {newCode && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                <p className="text-xs font-medium text-emerald-800">គណនីបានបង្កើត! ID របស់អ្នក:</p>
                <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-emerald-900">
                  {newCode}
                </p>
                <p className="mt-1 text-[11px] text-emerald-700">
                  រក្សាទុក ID នេះ — admin ឃើញវាដូចគ្នានៅផ្ទាំងគ្រប់គ្រង។
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || Boolean(newCode)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D97757] py-2.5 text-sm font-semibold text-white transition hover:bg-[#c56647] disabled:opacity-60"
            >
              <span>{loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </main>

      <section className="mx-auto max-w-6xl px-4 pb-12 md:px-8">
        <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-black">TRA Cloud AI MCP</h2>
              <p className="text-xs text-neutral-600">
                Connect any MCP-compatible AI client directly using your TRA API Key.
              </p>
            </div>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
              MCP Ready
            </span>
          </div>
          <div className="mt-3 rounded-xl border border-neutral-200 bg-white p-3 font-mono text-xs text-neutral-800 space-y-1">
            <p><strong>Endpoint:</strong> https://traa.cc.cd/api/mcp</p>
            <p><strong>Auth:</strong> Authorization: Bearer &lt;YOUR_TRA_API_KEY&gt;</p>
            <p><strong>Tools:</strong> tra_chat, tra_models, tra_generate, tra_usage, tra_balance</p>
          </div>
        </div>
      </section>
    </div>
  );
}
