"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { Key, ShieldCheck, Terminal } from "lucide-react";
import AuthForm from "@/components/AuthForm";

export default function HomePage() {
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
            <Link href="/login" className="hover:text-black">
              Login
            </Link>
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

        <div>
          <Suspense
            fallback={
              <div className="h-96 animate-pulse rounded-2xl border border-neutral-200 bg-neutral-50" />
            }
          >
            <AuthForm defaultMode="login" />
          </Suspense>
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
