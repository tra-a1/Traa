"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowUpRight, Sparkles } from "lucide-react";
import { TraLogo } from "@/components/TraLogo";
import { LangSwitch, useLang } from "@/app/platform/_lang";

/**
 * Public navigation for the DOPIE platform pages — English by default, with a
 * ខ្មែរ switch (see _lang.tsx).
 *
 * Two account states:
 *  - signed out  → "Log in" + a primary CTA to the chat
 *  - signed in   → the account's dashboard link + "Open chat"
 */

const LINKS = [
  { href: "/platform", en: "Home", kh: "ទំព័រដើម" },
  { href: "/platform/features", en: "Features", kh: "មុខងារ" },
  { href: "/platform/pricing", en: "Pricing", kh: "តម្លៃ" },
  { href: "/platform/guide", en: "Guide", kh: "ណែនាំ" },
  { href: "/apis", en: "Public APIs", kh: "Public APIs" },
];

interface Me {
  username?: string;
  name?: string;
  role?: string;
  user_code?: string;
}

export function PlatformNav({ active }: { active?: string }) {
  const pathname = usePathname();
  const { lang } = useLang();
  const [me, setMe] = useState<Me | null>(null);
  const [checked, setChecked] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        if (alive) setMe(res.ok && data?.user ? data.user : null);
      } catch {
        if (alive) setMe(null);
      } finally {
        if (alive) setChecked(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  const current = active || pathname;
  const t = (en: string, kh: string) => (lang === "kh" ? kh : en);

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/70 bg-white/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 md:px-8">
        <Link href="/platform" className="flex shrink-0 items-center gap-2.5">
          <TraLogo size={30} />
          <span className="text-[15px] font-bold tracking-tight">DOPIE</span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => {
            const on = current === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition ${
                  on ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                }`}
              >
                {lang === "kh" ? l.kh : l.en}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <LangSwitch />

          {checked && me ? (
            <>
              <Link
                href={me.role === "admin" ? "/king" : "/apikey/dashboard"}
                className="hidden items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 sm:inline-flex"
              >
                {me.role === "admin" ? t("King Panel", "King Panel") : t("Dashboard", "Dashboard")}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-xl bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t("Open chat", "បើក Chat")}</span>
                <span className="sm:hidden">Chat</span>
              </Link>
            </>
          ) : checked ? (
            <>
              <Link
                href="/login"
                className="rounded-xl px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
              >
                {t("Log in", "ចូល")}
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-xl bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t("Get started", "ចាប់ផ្តើម")}
              </Link>
            </>
          ) : (
            <span className="h-8 w-16" />
          )}

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="grid h-9 w-9 place-items-center rounded-xl border border-neutral-200 text-neutral-600 lg:hidden"
            aria-label="menu"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-neutral-100 bg-white px-4 pb-4 pt-2 lg:hidden">
          <ul className="space-y-1">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className={`block rounded-xl px-3 py-2.5 text-sm font-medium ${
                    current === l.href ? "bg-neutral-900 text-white" : "text-neutral-700 hover:bg-neutral-100"
                  }`}
                >
                  {lang === "kh" ? l.kh : l.en}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href={checked && me ? (me.role === "admin" ? "/king" : "/apikey/dashboard") : "/login"}
                className="block rounded-xl px-3 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
              >
                {checked && me ? t("Dashboard", "ផ្ទាំងគ្រប់គ្រង") : t("Log in", "ចូលប្រើប្រាស់")}
              </Link>
            </li>
          </ul>
        </div>
      )}
    </header>
  );
}

export function PlatformFooter() {
  const { lang } = useLang();
  const t = (en: string, kh: string) => (lang === "kh" ? kh : en);

  return (
    <footer className="mt-16 border-t border-neutral-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-4 md:px-8">
        <div>
          <div className="flex items-center gap-2.5">
            <TraLogo size={28} />
            <span className="text-sm font-bold tracking-tight">DOPIE</span>
          </div>
          <p className="mt-3 max-w-xs text-xs leading-relaxed text-neutral-500">
            {t(
              "An AI platform built for Khmer — chat, images and documents, Telegram bots and thousands of connected tools in one place.",
              "វេទិកា AI សម្រាប់ភាសាខ្មែរ — សន្ទនា, ស្វែងរក, បង្កើត bot Telegram និងភ្ជាប់ឧបករណ៍ជាច្រើននៅកន្លែងតែមួយ។"
            )}
          </p>
        </div>
        <div>
          <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
            {t("Product", "ផលិតផល")}
          </p>
          <ul className="space-y-1.5 text-xs text-neutral-600">
            <li><Link href="/" className="hover:text-neutral-900">{t("Chat", "Chat")}</Link></li>
            <li><Link href="/platform/features" className="hover:text-neutral-900">{t("All features", "មុខងារទាំងអស់")}</Link></li>
            <li><Link href="/platform/pricing" className="hover:text-neutral-900">{t("Pricing", "តម្លៃ")}</Link></li>
            <li><Link href="/request" className="hover:text-neutral-900">{t("Submit a request", "បំពេញពាក្យសុំ")}</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
            {t("Developers", "អ្នកអភិវឌ្ឍន៍")}
          </p>
          <ul className="space-y-1.5 text-xs text-neutral-600">
            <li><Link href="/apikey" className="hover:text-neutral-900">Developer Platform</Link></li>
            <li><Link href="/apikey/docs" className="hover:text-neutral-900">API Docs</Link></li>
            <li><Link href="/apikey/playground" className="hover:text-neutral-900">Playground</Link></li>
            <li><Link href="/apis" className="hover:text-neutral-900">Public APIs</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
            {t("Help", "ជំនួយ")}
          </p>
          <ul className="space-y-1.5 text-xs text-neutral-600">
            <li><Link href="/platform/guide" className="hover:text-neutral-900">{t("How to use", "របៀបប្រើ")}</Link></li>
            <li><Link href="/connect/bot" className="hover:text-neutral-900">{t("Connect a Telegram bot", "ភ្ជាប់ Telegram bot")}</Link></li>
            <li><Link href="/login" className="hover:text-neutral-900">{t("Log in", "ចូលប្រើប្រាស់")}</Link></li>
            <li><span className="text-neutral-400">traa.cc.cd</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-neutral-100 px-4 py-4 text-center text-[11px] text-neutral-400 md:px-8">
        {t("© DOPIE Platform — all rights reserved.", "© DOPIE Platform — រក្សាសិទ្ធិគ្រប់យ៉ាង")}
      </div>
    </footer>
  );
}
