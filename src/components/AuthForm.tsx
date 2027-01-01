"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, LogIn, UserPlus } from "lucide-react";

/**
 * Sign in / create account form.
 *
 * One component used by both `/login` (its own page) and `/apikey` (inside the
 * developer platform), so the two can never drift apart in behaviour.
 *
 * - Credential is username + password; email is optional on signup.
 * - A brand-new account gets an auto-generated 8-char ID (e.g. 7k3m9x2p); we show it once
 *   before sending the user into the dashboard.
 * - `next` (a same-origin path only) is honoured so a user who was sent to
 *   /login from another page lands back where they came from.
 */
export default function AuthForm({
  defaultMode = "login",
  redirectIfSignedIn = false,
  compact = false,
  stayOnPage = false,
}: {
  defaultMode?: "login" | "signup";
  redirectIfSignedIn?: boolean;
  compact?: boolean;
  /**
   * After a successful login/signup, reload the current URL instead of going
   * to /apikey/dashboard. Used by pages that must keep their query string
   * (e.g. /connect/bot?invite=... must not lose the invite).
   */
  stayOnPage?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"login" | "signup">(defaultMode);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [newCode, setNewCode] = useState("");

  // Only allow a local path back, never an absolute URL (open-redirect guard).
  const nextParam = searchParams?.get("next") || "";
  const safeNext =
    nextParam.startsWith("/") &&
    !nextParam.startsWith("//") &&
    !nextParam.includes("\\") &&
    !nextParam.includes("://");
  const nextPath = safeNext ? nextParam : "/apikey/dashboard";

  useEffect(() => {
    if (!redirectIfSignedIn) return;
    let cancelled = false;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.user?.userId) router.replace(nextPath);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [redirectIfSignedIn, nextPath, router]);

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
      // New accounts get an auto-generated 8-char ID; show it once, then go in.
      const go = () => {
        if (stayOnPage) {
          window.location.reload();
        } else {
          router.push(nextPath);
        }
      };
      const code = data?.user?.user_code;
      if (mode === "signup" && code) {
        setNewCode(String(code));
        window.setTimeout(go, 1800);
        return;
      }
      go();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs sm:p-8">
      <div className="mb-6 flex rounded-xl bg-neutral-100 p-1">
        <button
          type="button"
          onClick={() => setMode("login")}
          className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
            mode === "login" ? "bg-white text-black shadow-xs" : "text-neutral-600"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <LogIn className="h-3.5 w-3.5" /> Sign In
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMode("signup")}
          className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
            mode === "signup" ? "bg-white text-black shadow-xs" : "text-neutral-600"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <UserPlus className="h-3.5 w-3.5" /> Create Account
          </span>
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
              autoComplete="name"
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
              autoComplete="email"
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
            autoComplete={mode === "login" ? "current-password" : "new-password"}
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
          className={`flex w-full items-center justify-center gap-2 rounded-xl bg-[#D97757] py-2.5 text-sm font-semibold text-white transition hover:bg-[#c56647] disabled:opacity-60 ${
            compact ? "" : "mt-1"
          }`}
        >
          <span>{loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}</span>
          <ArrowRight className="h-4 w-4" />
        </button>

        <p className="text-center text-[11px] text-neutral-500">
          {mode === "login" ? (
            <>
              No account yet?{" "}
              <button
                type="button"
                onClick={() => setMode("signup")}
                className="font-semibold text-[#D97757] hover:underline"
              >
                Create one
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => setMode("login")}
                className="font-semibold text-[#D97757] hover:underline"
              >
                Sign in
              </button>
            </>
          )}
        </p>
      </form>
    </div>
  );
}
