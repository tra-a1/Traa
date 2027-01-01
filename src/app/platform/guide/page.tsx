"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Check,
  Key,
  MessageSquare,
  Plug,
  Puzzle,
  Search,
  Shield,
  Sparkles,
  Terminal,
  Users,
} from "lucide-react";
import { PlatformFooter, PlatformNav } from "@/components/PlatformNav";
import { useLang } from "../_lang";

const COPY = {
  en: {
    badge: "Step-by-step guide",
    h1: "How to use DOPIE — from first visit to everything",
    intro:
      "There are six short steps. Follow them once and you will know the important parts of the product in a few minutes.",
    tipsTitle: "Quick tips",
    tips: [
      { title: "Be specific", desc: "Say what you want — length, language and format." },
      { title: "Never share passwords", desc: "Your password and API keys are yours alone." },
      { title: "Start small", desc: "Try a short question before asking for something big." },
      { title: "Enable MCP only when needed", desc: "Turn on just the tools you actually use." },
    ],
    ctaTitle: "Still have a question?",
    ctaDesc: "Submit a request — an admin replies to you on Telegram.",
    cta1: "Submit a request",
    cta2: "Open chat",
    steps: [
      {
        title: "Create an account (or skip it)",
        body: "Open the chat and start typing straight away — no account needed. If you want to keep your history, memory and API keys, sign up.",
        bullets: [
          "Go to /login and choose \"Create account\"",
          "Pick a username (a-z, 0-9, . _ -) and a password of 6+ characters",
          "No email, no credit card — create it and you are in",
        ],
        linkLabel: "Go to login",
      },
      {
        title: "Chat with DOPIE",
        body: "Type whatever you want to ask, in Khmer or English. DOPIE replies in the language you write in and can read images and documents.",
        bullets: [
          "Use the paperclip to attach an image or a PDF",
          "Conversations are saved automatically when you are signed in",
          "Switch the AI model from the selector above the composer",
        ],
        linkLabel: "Open chat",
      },
      {
        title: "Connect a Telegram bot",
        body: "Let people ask DOPIE inside Telegram at any time — paste the token from @BotFather once and you are done.",
        bullets: [
          "Open @BotFather in Telegram → /newbot → copy the token",
          "Go to /connect/bot → enter the 6-character code (from an admin) → paste the token",
          "If you are an admin: create a code in the King Panel → Telegram Bots",
          "A code works once and expires after 24 hours",
        ],
        linkLabel: "Connect a bot",
      },
      {
        title: "Create an API key and try it",
        body: "If you want DOPIE inside your own app — create a key in the dashboard and test it in the Playground.",
        bullets: [
          "Dashboard → API Keys → create a new key",
          "Copy the key and store it safely (it is shown once)",
          "The Playground has curl / TypeScript / Python examples",
        ],
        linkLabel: "Open Developer Platform",
      },
      {
        title: "Connect MCP tools (optional)",
        body: "MCP lets DOPIE use outside tools — for example searching the web, reading files or doing maths.",
        bullets: [
          "Go to /mcp and press \"Add server\"",
          "Give it a name and the URL of the MCP server",
          "Enable or disable individual tools as you like",
        ],
        linkLabel: "View MCP",
      },
      {
        title: "Search public APIs",
        body: "A catalogue of thousands of public APIs, organised by category — search and connect instantly.",
        bullets: [
          "Type a keyword such as weather, currency or image",
          "Pick a category on the left to narrow the list",
          "Tap a name to open its official site",
        ],
        linkLabel: "Search APIs",
      },
    ],
  },
  kh: {
    badge: "ណែនាំរបៀបប្រើ",
    h1: "របៀបប្រើ DOPIE — ពីដំបូងដល់ចប់",
    intro:
      "មាន ៦ ជំហានខ្លីៗ។ ធ្វើតាមម្តងមួយៗ ហើយអ្នកនឹងចេះប្រើគ្រប់មុខងារសំខាន់ៗក្នុងរយៈពេលប៉ុន្មាននាទី។",
    tipsTitle: "ពាក្យណែនាំខ្លីៗ",
    tips: [
      { title: "សរសេរឲ្យច្បាស់", desc: "ប្រាប់អ្វីដែលអ្នកចង់បាន — ប្រវែង ភាសា និងទម្រង់។" },
      { title: "កុំចែករំលែកលេខសម្ងាត់", desc: "លេខសម្ងាត់ និង API key គឺសម្រាប់អ្នកតែម្នាក់។" },
      { title: "ចាប់ផ្តើមតូច", desc: "សាកល្បងជាមួយសំណួរខ្លីៗ មុននឹងសុំអ្វីធំ។" },
      { title: "ប្រើ MCP ពេលត្រូវការ", desc: "បើកតែឧបករណ៍ដែលអ្នកប្រើពិតប្រាកដ។" },
    ],
    ctaTitle: "មានសំណួរទេ?",
    ctaDesc: "បំពេញពាក្យសុំ — admin នឹងឆ្លើយតបមកអ្នកវិញតាម Telegram។",
    cta1: "បំពេញពាក្យសុំ",
    cta2: "បើក Chat",
    steps: [
      {
        title: "បង្កើតគណនី (ឬក៏មិនបង្កើតក៏បាន)",
        body: "បើកទំព័រ Chat ហើយសរសេរបានភ្លាម — មិនចាំបាច់គណនីទេ។ ប៉ុន្តែបើអ្នកចង់រក្សាទុកប្រវត្តិសន្ទនា, ការចងចាំ និងបង្កើត API key សូមចុះឈ្មោះ។",
        bullets: [
          "ចូលទៅ /login ហើយជ្រើស \"បង្កើតគណនី\"",
          "ដាក់ username (a-z, 0-9, . _ -) និងលេខសម្ងាត់ ៦ តួរឡើង",
          "គ្មានអ៊ីមែល គ្មានកាតឥណទាន — ចុចបង្កើត ហើយចូលបានភ្លាម",
        ],
        linkLabel: "ទៅទំព័រ Login",
      },
      {
        title: "សន្ទនាជាមួយ DOPIE",
        body: "សរសេរអ្វីដែលអ្នកចង់សួរ ជាភាសាខ្មែរ ឬអង់គ្លេស។ DOPIE ឆ្លើយតាមភាសាដែលអ្នកសរសេរ ហើយអាចអានរូបភាព និងឯកសារបាន។",
        bullets: [
          "ចុចរូបភាព 📎 ដើម្បីភ្ជាប់រូបភាព ឬ PDF",
          "ប្រវត្តិសន្ទនារក្សាទុកស្វ័យប្រវត្តិ (បើបានចូលគណនី)",
          "ប្តូរម៉ូដែល AI បានពីប្រអប់ជ្រើសរើស ខាងលើប្រអប់សរសេរ",
        ],
        linkLabel: "បើក Chat",
      },
      {
        title: "ភ្ជាប់ Telegram bot",
        body: "ឲ្យគេសួរ DOPIE តាម Telegram បានគ្រប់ពេល — គ្រាន់តែបញ្ចូល token ពី @BotFather ម្តងគត់។",
        bullets: [
          "បើក @BotFather ក្នុង Telegram → /newbot → ចម្លង token",
          "ចូល /connect/bot → ដាក់ code ៦ ខ្ទង់ (ពី admin) → បញ្ចូល token",
          "ឬបើអ្នកជា admin៖ បង្កើត code នៅ King Panel → Telegram Bots",
          "Code ប្រើបានតែម្តង ហើយផុតកំណត់ក្នុង ២៤ ម៉ោង",
        ],
        linkLabel: "ភ្ជាប់ bot ឥឡូវ",
      },
      {
        title: "បង្កើត API key និងសាកល្បង",
        body: "បើអ្នកចង់ភ្ជាប់ DOPIE ទៅកម្មវិធីរបស់អ្នក — បង្កើត key ក្នុង Dashboard ហើយសាកល្បងក្នុង Playground។",
        bullets: [
          "Dashboard → API Keys → បង្កើត key ថ្មី",
          "ចម្លង key ទុកឲ្យបានសុវត្ថិភាព (បង្ហាញតែម្តង)",
          "Playground មានឧទាហរណ៍ curl / TypeScript / Python",
        ],
        linkLabel: "ទៅ Developer Platform",
      },
      {
        title: "ភ្ជាប់ឧបករណ៍ MCP (ស្រេចចិត្ត)",
        body: "MCP អនុញ្ញាតឲ្យ DOPIE ប្រើឧបករណ៍ខាងក្រៅ — ដូចជាស្វែងរកអ៊ីនធឺណិត, អានឯកសារ ឬគណនា។",
        bullets: [
          "ចូល /mcp ហើយចុច \"បន្ថែម server\"",
          "ដាក់ឈ្មោះ និង URL របស់ MCP server",
          "បើក/បិទឧបករណ៍មួយៗបានតាមចិត្ត",
        ],
        linkLabel: "មើល MCP",
      },
      {
        title: "ស្វែងរក API សាធារណៈ",
        body: "បណ្ណាល័យ API សាធារណៈរាប់ពាន់ រៀបចំតាមប្រភេទ — ស្វែងរក ហើយភ្ជាប់បានភ្លាម។",
        bullets: [
          "វាយពាក្យគន្លឹះ ដូចជា weather, currency, image",
          "ជ្រើសប្រភេទខាងឆ្វេង ដើម្បីបង្រួមលទ្ធផល",
          "ចុចលើឈ្មោះ ដើម្បីបើកគេហទំព័រផ្លូវការ",
        ],
        linkLabel: "ស្វែងរក API",
      },
    ],
  },
} as const;

const STEP_ICONS = [Users, MessageSquare, Bot, Key, Puzzle, Search];
const STEP_HREFS = ["/login", "/", "/connect/bot", "/apikey", "/mcp", "/apis"];
const STEP_NUMS = ["1", "2", "3", "4", "5", "6"];
const TIP_ICONS = [Sparkles, Shield, Terminal, Plug];

export default function GuidePage() {
  const { lang } = useLang();
  const c = COPY[lang];

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <PlatformNav active="/platform/guide" />

      <div className="border-b border-neutral-200/70 bg-gradient-to-b from-neutral-50 to-white">
        <div className="mx-auto max-w-6xl px-4 py-12 md:px-8 md:py-16">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-700">
            {c.badge}
          </span>
          <h1 className="mt-4 max-w-2xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            {c.h1}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-neutral-600 sm:text-base">{c.intro}</p>
        </div>
      </div>

      <main className="mx-auto max-w-4xl px-4 py-12 md:px-8">
        <ol className="space-y-4">
          {c.steps.map((s, i) => {
            const Icon = STEP_ICONS[i];
            return (
              <li
                key={s.title}
                className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
              >
                <div className="flex items-start gap-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-neutral-900 text-base font-bold text-white">
                    {STEP_NUMS[i]}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold tracking-tight">{s.title}</h2>
                      <Icon className="h-4 w-4 text-[#D97757]" />
                    </div>

                    <p className="mt-2 text-[13px] leading-relaxed text-neutral-600">{s.body}</p>

                    <ul className="mt-4 space-y-2">
                      {s.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-2 text-xs text-neutral-700">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>

                    <Link
                      href={STEP_HREFS[i]}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 transition hover:bg-neutral-50"
                    >
                      {s.linkLabel}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        <section className="mt-14">
          <h2 className="mb-5 text-lg font-bold tracking-tight">{c.tipsTitle}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {c.tips.map((t, i) => {
              const Icon = TIP_ICONS[i];
              return (
                <div key={t.title} className="rounded-2xl border border-neutral-200/80 bg-neutral-50 p-4">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-white text-neutral-700">
                    <Icon className="h-4 w-4" />
                  </span>
                  <h3 className="mt-3 text-[13px] font-semibold">{t.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-600">{t.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-14 rounded-3xl bg-neutral-900 px-6 py-10 text-center text-white">
          <h2 className="text-xl font-bold tracking-tight">{c.ctaTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-neutral-300">{c.ctaDesc}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <Link
              href="/request"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-neutral-900 hover:bg-neutral-100"
            >
              {c.cta1}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
            >
              {c.cta2}
            </Link>
          </div>
        </section>
      </main>

      <PlatformFooter />
    </div>
  );
}
