"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Blocks,
  BookOpen,
  Bot,
  Brain,
  Cpu,
  Globe,
  Image as ImageIcon,
  Key,
  Lock,
  MessageSquare,
  Puzzle,
  Search,
  Shield,
  Sparkles,
  Terminal,
  Users,
  Zap,
} from "lucide-react";
import { PlatformFooter, PlatformNav } from "@/components/PlatformNav";
import { useLang } from "./_lang";
import { API_CATEGORIES, API_COUNT, API_CATEGORY_COUNT, API_SAMPLE } from "./_data";

const COPY = {
  en: {
    badge: "DOPIE Platform · everything in one place",
    h1a: "AI built for Khmer",
    h1b: "simple, and complete",
    intro:
      `Chat, analyse images and documents, remember what matters, build a Telegram bot, connect MCP tools and use ${API_COUNT.toLocaleString()} public APIs — all in one platform you can actually see and understand.`,
    cta1: "Get started",
    cta2: "See all features",
    cta3: "Pricing",
    fine: "No payment needed · no credit card · an account in 30 seconds",
    counters: [
      { label: "Public APIs" },
      { label: "AI models" },
      { label: "Languages" },
      { label: "Cost" },
    ],
    langValue: "Khmer / English",
    priceValue: "Free",
    featuresTitle: "Everything you need",
    featuresDesc:
      "Every important feature, laid out clearly and easy to use — tap a card to go straight there.",
    features: [
      {
        title: "Khmer-first AI chat",
        desc: "Ask anything — answers in natural Khmer, keeps your history and remembers what matters.",
        cta: "Open chat",
      },
      {
        title: "Images and documents",
        desc: "Send a photo or a PDF and the AI reads, summarises or answers questions about it immediately.",
        cta: "Learn more",
      },
      {
        title: "Memory that stays",
        desc: "DOPIE remembers your preferences and details so answers fit you better over time.",
        cta: "Learn more",
      },
      {
        title: "Your own Telegram bot",
        desc: "Connect a bot of your own in two minutes — no code, no API key to wire up.",
        cta: "Connect a bot",
      },
      {
        title: "MCP — connect real tools",
        desc: "Plug in MCP servers so the AI can actually search, calculate and read files.",
        cta: "View MCP",
      },
      {
        title: `Search ${API_COUNT.toLocaleString()} public APIs`,
        desc: `A catalogue of ${API_COUNT.toLocaleString()} public APIs across ${API_CATEGORY_COUNT} categories — search and connect instantly.`,
        cta: "Search APIs",
      },
      {
        title: "Developer Platform",
        desc: "Create API keys, track usage, try endpoints in the Playground and read full docs.",
        cta: "Open Developer",
      },
      {
        title: "Khmer word bank",
        desc: "Khmer words, meanings and usage — helping the AI understand the language more deeply.",
        cta: "Learn more",
      },
    ],
    stepsTitle: "Up and running in 3 steps",
    stepsDesc: "Just open it and type — nothing complicated.",
    steps: [
      { title: "Create an account", desc: "Sign up with a username and password — no email, no payment." },
      { title: "Chat or connect a bot", desc: "Start chatting, or connect a Telegram bot so people can ask any time." },
      { title: "Use the API and MCP", desc: "Create an API key, connect MCP servers and use the public API catalogue." },
    ],
    apisBadge: "Public APIs",
    apisTitle: `${API_COUNT.toLocaleString()} APIs across ${API_CATEGORY_COUNT} categories`,
    apisDesc:
      "Find the API you need — from weather and images to open data and digital currency. See the name, category, auth requirement and a direct link.",
    apisCta: "Browse the catalogue",
    trustTitle: "Why it is safe and simple",
    trust: [
      { title: "Private by default", desc: "Your account and your chats are never shown to anyone else." },
      { title: "Secure", desc: "Passwords are hashed, sessions are signed and the important endpoints are rate limited." },
      { title: "Fast", desc: "Quick answers with the latest models and live streaming as the text is written." },
      { title: "Khmer + English", desc: "Understands Khmer and replies in the language you write in." },
    ],
    finalTitle: "Try DOPIE now",
    finalDesc: "Free, no credit card — open the chat and ask whatever you want to know.",
    final1: "Open chat",
    final2: "Log in",
    final3: "Submit a request",
  },
  kh: {
    badge: "DOPIE Platform · អ្វីៗទាំងអស់នៅកន្លែងតែមួយ",
    h1a: "AI សម្រាប់ភាសាខ្មែរ",
    h1b: "ងាយស្រួលប្រើ និងគ្រប់យ៉ាង",
    intro:
      `សន្ទនា, វិភាគរូបភាព និងឯកសារ, ចងចាំអ្វីៗសំខាន់, បង្កើត Telegram bot, ភ្ជាប់ឧបករណ៍ MCP និងប្រើ API សាធារណៈជាង ${API_COUNT.toLocaleString()} — ទាំងអស់នៅក្នុងវេទិកាមួយ ដែលអ្នកអាចមើលឃើញគ្រប់យ៉ាងយ៉ាងច្បាស់។`,
    cta1: "ចាប់ផ្តើមឥឡូវ",
    cta2: "មើលមុខងារទាំងអស់",
    cta3: "តម្លៃ",
    fine: "មិនចាំបាច់បញ្ចូលប្រាក់ · គ្មានកាតឥណទាន · មានគណនីក្នុង ៣០ វិនាទី",
    counters: [
      { label: "API សាធារណៈ" },
      { label: "ម៉ូដែល AI" },
      { label: "ភាសា" },
      { label: "គិតថ្លៃ" },
    ],
    langValue: "ខ្មែរ / អង់គ្លេស",
    priceValue: "0 រៀល",
    featuresTitle: "មានអ្វីគ្រប់យ៉ាង",
    featuresDesc:
      "គ្រប់មុខងារសំខាន់ៗ រៀបចំល្អ មើលឃើញច្បាស់ និងងាយប្រើ — ចុចលើកាតដើម្បីទៅកាន់វា។",
    features: [
      {
        title: "សន្ទនា AI ជាភាសាខ្មែរ",
        desc: "សួរអ្វីក៏បាន — ឆ្លើយជាភាសាខ្មែរធម្មតា, រក្សាប្រវត្តិសន្ទនា និងចងចាំអ្វីដែលសំខាន់។",
        cta: "បើក Chat",
      },
      {
        title: "វិភាគរូបភាព និងឯកសារ",
        desc: "ផ្ញើរូបភាព ឬ PDF ហើយ AI អាន សង្ខេប ឬឆ្លើយសំណួរពីវាបានភ្លាម។",
        cta: "មើលបន្ថែម",
      },
      {
        title: "ចងចាំអ្វីដែលសំខាន់ (Memory)",
        desc: "DOPIE ចងចាំចំណង់ចំណូលចិត្ត និងព័ត៌មានរបស់អ្នក ដើម្បីឆ្លើយបានកាន់តែត្រូវចិត្ត។",
        cta: "មើលបន្ថែម",
      },
      {
        title: "បង្កើត Telegram Bot",
        desc: "ភ្ជាប់ bot ផ្ទាល់ខ្លួនក្នុង ២ នាទី — គ្មាន API key ត្រូវសរសេរកូដ។",
        cta: "ភ្ជាប់ bot",
      },
      {
        title: "MCP — ភ្ជាប់ឧបករណ៍ខាងក្រៅ",
        desc: "ភ្ជាប់ MCP server ដើម្បីឲ្យ AI ប្រើឧបករណ៍ពិតៗ — ស្វែងរក, គណនា, អានឯកសារ។",
        cta: "មើល MCP",
      },
      {
        title: `ស្វែងរក API សាធារណៈ ${API_COUNT.toLocaleString()}`,
        desc: `បណ្ណាល័យ API សាធារណៈជាង ${API_CATEGORY_COUNT} ប្រភេទ — ស្វែងរក និងភ្ជាប់បានភ្លាម។`,
        cta: "ស្វែងរក API",
      },
      {
        title: "Developer Platform",
        desc: "បង្កើត API key, តាមដានការប្រើប្រាស់, សាកល្បងក្នុង Playground និងអាន Docs ពេញលេញ។",
        cta: "ទៅ Developer",
      },
      {
        title: "វចនានុក្រមពាក្យខ្មែរ",
        desc: "ពាក្យខ្មែរ អត្ថន័យ និងការប្រើប្រាស់ — ជួយឲ្យ AI យល់ភាសាខ្មែរកាន់តែជ្រៅ។",
        cta: "មើលបន្ថែម",
      },
    ],
    stepsTitle: "ចាប់ផ្តើមក្នុង ៣ ជំហាន",
    stepsDesc: "គ្រាន់តែបើក ហើយសរសេរ — គ្មានអ្វីស្មុគស្មាញ។",
    steps: [
      { title: "បង្កើតគណនី", desc: "ចុះឈ្មោះដោយ username និងលេខសម្ងាត់ — មិនចាំបាច់អ៊ីមែល មិនចាំបាច់បង់ប្រាក់។" },
      { title: "សន្ទនា ឬភ្ជាប់ bot", desc: "ចាប់ផ្តើមសន្ទនានៅ Chat ឬភ្ជាប់ Telegram bot ឲ្យគេសួរបានគ្រប់ពេល។" },
      { title: "ប្រើ API និង MCP", desc: "បង្កើត API key, ភ្ជាប់ MCP servers និងប្រើ API សាធារណៈដែលមានស្រាប់។" },
    ],
    apisBadge: "API សាធារណៈ",
    apisTitle: `${API_COUNT.toLocaleString()} API ក្នុង ${API_CATEGORY_COUNT} ប្រភេទ`,
    apisDesc:
      "ស្វែងរក API ដែលអ្នកចង់បាន — ពីអាកាសធាតុ, រូបភាព, ទិន្នន័យបើកចំហ រហូតដល់ប្រាក់កញ្ចក់ឌីជីថល។ មើលឈ្មោះ, ប្រភេទ, តម្រូវការ auth និងតំណភ្ជាប់ផ្ទាល់។",
    apisCta: "ស្វែងរកក្នុងបណ្ណាល័យ",
    trustTitle: "ហេតុអ្វីវាសុវត្ថិភាព និងងាយស្រួល",
    trust: [
      { title: "ទិន្នន័យឯកជន", desc: "គណនី និងសន្ទនារបស់អ្នកមិនបង្ហាញឲ្យអ្នកផ្សេងឡើយ។" },
      { title: "សុវត្ថិភាព", desc: "ពាក្យសម្ងាត់ដាក់លេខកូដ (hash), session មានហត្ថលេខា, rate limit គ្រប់ endpoint។" },
      { title: "លឿន", desc: "ឆ្លើយតបលឿន ជាមួយម៉ូដែល AI ថ្មីៗ និង stream បង្ហាញបន្តិចម្តងៗ។" },
      { title: "ភាសាខ្មែរ + អង់គ្លេស", desc: "យល់ភាសាខ្មែរ ហើយឆ្លើយតាមភាសាដែលអ្នកសរសេរ។" },
    ],
    finalTitle: "សាកល្បង DOPIE ឥឡូវនេះ",
    finalDesc: "គ្មានថ្លៃ, គ្មានកាតឥណទាន — បើក Chat ហើយសរសេរអ្វីដែលអ្នកចង់ដឹង។",
    final1: "បើក Chat",
    final2: "ចូលប្រើប្រាស់",
    final3: "បំពេញពាក្យសុំ",
  },
} as const;

const FEATURE_ICONS = [MessageSquare, ImageIcon, Brain, Bot, Puzzle, Search, Key, BookOpen];
const FEATURE_HREFS = [
  "/",
  "/platform/features",
  "/platform/features",
  "/connect/bot",
  "/mcp",
  "/apis",
  "/apikey",
  "/platform/features",
];
const STEP_ICONS = [Users, MessageSquare, Terminal];
const TRUST_ICONS = [Lock, Shield, Zap, Globe];
const STEP_NUMS = ["1", "2", "3"];

export default function PlatformPage() {
  const { lang } = useLang();
  const c = COPY[lang];

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <PlatformNav active="/platform" />

      {/* hero */}
      <section className="relative overflow-hidden border-b border-neutral-200/70 bg-gradient-to-b from-neutral-50 to-white">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[820px] -translate-x-1/2 rounded-full bg-[#D97757]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-64 w-[420px] rounded-full bg-sky-100/40 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-14 md:px-8 md:pb-20 md:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1 text-[11px] font-semibold text-neutral-600 shadow-sm">
              <Sparkles className="h-3 w-3 text-[#D97757]" />
              {c.badge}
            </span>

            <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-neutral-900 sm:text-5xl">
              {c.h1a}
              <br />
              <span className="bg-gradient-to-r from-[#D97757] to-amber-500 bg-clip-text text-transparent">
                {c.h1b}
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-neutral-600 sm:text-base">
              {c.intro}
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-neutral-800"
              >
                {c.cta1}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/platform/features"
                className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-5 py-3 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-50"
              >
                {c.cta2}
              </Link>
              <Link
                href="/platform/pricing"
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-3 text-sm font-semibold text-neutral-600 transition hover:bg-neutral-100"
              >
                {c.cta3}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <p className="mt-4 text-[11px] text-neutral-400">{c.fine}</p>
          </div>

          {/* counters */}
          <div className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-3 md:grid-cols-4">
            <div className="rounded-2xl border border-neutral-200/80 bg-white p-4 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <Globe className="mx-auto mb-2 h-4 w-4 text-[#D97757]" />
              <p className="text-lg font-bold tabular-nums tracking-tight">{API_COUNT.toLocaleString()}</p>
              <p className="mt-0.5 text-[11px] text-neutral-500">{c.counters[0].label}</p>
            </div>
            <div className="rounded-2xl border border-neutral-200/80 bg-white p-4 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <Cpu className="mx-auto mb-2 h-4 w-4 text-[#D97757]" />
              <p className="text-lg font-bold tabular-nums tracking-tight">2</p>
              <p className="mt-0.5 text-[11px] text-neutral-500">{c.counters[1].label}</p>
            </div>
            <div className="rounded-2xl border border-neutral-200/80 bg-white p-4 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <MessageSquare className="mx-auto mb-2 h-4 w-4 text-[#D97757]" />
              <p className="text-lg font-bold tracking-tight">{c.langValue}</p>
              <p className="mt-0.5 text-[11px] text-neutral-500">{c.counters[2].label}</p>
            </div>
            <div className="rounded-2xl border border-neutral-200/80 bg-white p-4 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <Zap className="mx-auto mb-2 h-4 w-4 text-[#D97757]" />
              <p className="text-lg font-bold tracking-tight">{c.priceValue}</p>
              <p className="mt-0.5 text-[11px] text-neutral-500">{c.counters[3].label}</p>
            </div>
          </div>
        </div>
      </section>

      {/* features grid */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-8">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold tracking-tight">{c.featuresTitle}</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-neutral-600">{c.featuresDesc}</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {c.features.map((f, i) => {
            const Icon = FEATURE_ICONS[i];
            return (
              <Link
                key={f.title}
                href={FEATURE_HREFS[i]}
                className="group flex flex-col rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-[0_6px_24px_rgba(16,24,40,0.07)]"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-neutral-900 text-white">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <h3 className="mt-4 text-sm font-semibold tracking-tight">{f.title}</h3>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-neutral-500">{f.desc}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-semibold text-[#D97757]">
                  {f.cta}
                  <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* how it works */}
      <section className="border-y border-neutral-200/70 bg-neutral-50">
        <div className="mx-auto max-w-6xl px-4 py-16 md:px-8">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold tracking-tight">{c.stepsTitle}</h2>
            <p className="mt-2 text-sm text-neutral-600">{c.stepsDesc}</p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {c.steps.map((s, i) => {
              const Icon = STEP_ICONS[i];
              return (
                <div key={s.title} className="relative rounded-2xl border border-neutral-200 bg-white p-6">
                  <span className="absolute right-5 top-4 text-4xl font-black tabular-nums text-neutral-100">
                    {STEP_NUMS[i]}
                  </span>
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-700">
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <h3 className="mt-4 text-sm font-semibold tracking-tight">{s.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* API catalogue preview */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-8">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-[11px] font-semibold text-sky-700">
              <Blocks className="h-3 w-3" />
              {c.apisBadge}
            </span>
            <h2 className="mt-4 text-2xl font-bold tracking-tight">{c.apisTitle}</h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-neutral-600">{c.apisDesc}</p>

            <div className="mt-5 flex flex-wrap gap-1.5">
              {API_CATEGORIES.slice(0, 8).map((cat) => (
                <span
                  key={cat.name}
                  className="rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-600"
                >
                  {cat.name}
                  <span className="ml-1 tabular-nums text-neutral-400">{cat.count}</span>
                </span>
              ))}
            </div>

            <Link
              href="/apis"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800"
            >
              {c.apisCta}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-2 shadow-[0_8px_32px_rgba(16,24,40,0.06)]">
            <div className="flex items-center gap-1.5 border-b border-neutral-100 px-3 py-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="ml-2 text-[11px] text-neutral-400">public-apis · dopie</span>
            </div>
            <ul className="divide-y divide-neutral-50">
              {API_SAMPLE.map((a) => (
                <li key={a.name + a.url} className="flex items-start gap-3 px-3 py-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D97757]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-neutral-800">{a.name}</p>
                    <p className="truncate text-[11px] text-neutral-500">{a.desc}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] text-neutral-600">
                    {a.category}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* trust */}
      <section className="border-t border-neutral-200/70 bg-neutral-50">
        <div className="mx-auto max-w-6xl px-4 py-16 md:px-8">
          <h2 className="mb-8 text-center text-2xl font-bold tracking-tight">{c.trustTitle}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {c.trust.map((item, i) => {
              const Icon = TRUST_ICONS[i];
              return (
                <div key={item.title} className="rounded-2xl bg-white p-5">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
                    <Icon className="h-4 w-4" />
                  </span>
                  <h3 className="mt-3 text-sm font-semibold">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-500">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* cta */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-neutral-900 px-6 py-12 text-center text-white md:px-12">
          <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-[#D97757]/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-14 -left-6 h-48 w-48 rounded-full bg-sky-500/20 blur-3xl" />

          <h2 className="relative text-2xl font-bold tracking-tight sm:text-3xl">{c.finalTitle}</h2>
          <p className="relative mx-auto mt-3 max-w-lg text-sm leading-relaxed text-neutral-300">
            {c.finalDesc}
          </p>

          <div className="relative mt-7 flex flex-wrap justify-center gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-neutral-900 hover:bg-neutral-100"
            >
              {c.final1}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
            >
              {c.final2}
            </Link>
            <Link
              href="/request"
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-3 text-sm font-semibold text-neutral-300 hover:text-white"
            >
              {c.final3}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <PlatformFooter />
    </div>
  );
}
