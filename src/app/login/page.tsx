"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import AuthForm from "@/components/AuthForm";

/**
 * Standalone login page (dopie.cc.cd/login).
 *
 * Same credentials as /apikey (username + password), but its own place: a user
 * who was sent here signs in and lands back on the page they came from
 * (`?next=` is validated as a local path inside AuthForm).
 *
 * Redirects straight to the dashboard if a session already exists.
 */
export default function LoginPage() {
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <header className="border-b border-neutral-200 px-4 py-4 md:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#D97757] text-sm font-bold text-white">
              T
            </span>
            <span className="text-base font-bold tracking-tight">DOPIE</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium text-neutral-600">
            <Link href="/" className="rounded-lg bg-black px-2.5 py-1 text-xs font-medium text-white hover:bg-neutral-800">
              Back to Chat
            </Link>
            <Link href="/platform" className="hover:text-black">
              Platform
            </Link>
            <Link href="/apikey" className="hover:text-black">
              Developer Platform
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl grid-cols-1 gap-10 px-4 py-12 md:grid-cols-2 md:items-center md:px-8 md:py-20">
        <div className="space-y-5">
          <span className="inline-block rounded-full bg-[#D97757]/10 px-3 py-1 text-xs font-semibold text-[#D97757]">
            DOPIE Login
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-black sm:text-4xl">
            ចូលប្រើគណនី DOPIE
          </h1>
          <p className="text-base leading-relaxed text-neutral-600">
            ប្រើ <strong>username</strong> និង <strong>password</strong> របស់អ្នក។
            គណនីថ្មីទទួលបាន ID ៨ខ្ទង់ (លេខលាយអក្សរ) ដូចជា{" "}
            <span className="font-mono font-semibold">7k3m9x2p</span>{" "}
            ដោយស្វ័យប្រវត្តិ ហើយ admin ឃើញវានៅផ្ទាំងគ្រប់គ្រង។
          </p>
          <ul className="space-y-2 text-sm text-neutral-600">
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D97757]" />
              ចូលប្រើបានគ្រប់ឧបករណ៍ (ទូរស័ព្ទ / កុំព្យូទ័រ)
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D97757]" />
              គណនីដូចគ្នាប្រើបានទាំង Chat, API keys និង Telegram bot
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D97757]" />
              មិនចាំបាច់បញ្ចូល email ទេ
            </li>
          </ul>
        </div>

        <div>
          <Suspense
            fallback={
              <div className="h-96 animate-pulse rounded-2xl border border-neutral-200 bg-neutral-50" />
            }
          >
            <AuthForm defaultMode="login" redirectIfSignedIn />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
