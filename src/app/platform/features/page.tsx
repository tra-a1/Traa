"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Check, X } from "lucide-react";
import { PlatformFooter, PlatformNav } from "@/components/PlatformNav";
import { useLang } from "../_lang";
import { API_COUNT } from "../_data";

type Group = { title: string; desc: string; items: { name: string; desc: string }[] };

const EN: Group[] = [
  {
    title: "Chat and messaging",
    desc: "The everyday things you do in the chat window",
    items: [
      { name: "Chat in Khmer", desc: "Replies in the language you write in, with natural Khmer that does not feel stiff." },
      { name: "Live streaming", desc: "See the answer as it is written instead of waiting for the whole thing." },
      { name: "Conversation history (Sessions)", desc: "Every conversation is saved so you can pick it up again later." },
      { name: "Pick the AI model", desc: "Switch between the fast model and the stronger one, depending on the task." },
      { name: "Attach files", desc: "Send an image or a PDF and ask about its contents straight away." },
      { name: "Edit and copy answers", desc: "Copy, regenerate, or follow up on an earlier answer." },
    ],
  },
  {
    title: "Memory and personalisation",
    desc: "DOPIE knows what matters to you",
    items: [
      { name: "Memory", desc: "Keeps the important details so later answers fit you better." },
      { name: "Manage memory", desc: "View, delete or turn memory off at any time in Settings." },
      { name: "Your profile", desc: "Your name, language and preferences are used when answering." },
      { name: "Khmer word bank", desc: "Khmer words, meanings and usage — helping the AI understand the language more deeply." },
    ],
  },
  {
    title: "Telegram and bots",
    desc: "Put DOPIE inside Telegram",
    items: [
      { name: "Your own bot", desc: "Connect a bot by pasting the token from @BotFather — no code to write." },
      { name: "6-character invite code", desc: "Send a code to your customer and they connect a bot in two minutes." },
      { name: "One use · 24 hours", desc: "A code connects exactly one bot and expires 24 hours after it is created." },
      { name: "Answer requests by Telegram", desc: "Someone fills in the form, you reply — and the answer reaches them as a chat message." },
      { name: "Manage every bot", desc: "See the connected bots, their status, and enable or disable them from the panel." },
    ],
  },
  {
    title: "Developers (API)",
    desc: "For when you want DOPIE inside your own app",
    items: [
      { name: "API keys", desc: "Create, disable, re-enable and delete keys from your own dashboard." },
      { name: "Playground", desc: "Try endpoints with a button click — no code required." },
      { name: "Full docs", desc: "curl, TypeScript and Python examples for every endpoint." },
      { name: "Usage tracking", desc: "See logs, status codes, latency and call counts in the dashboard." },
      { name: "Clear rate limits", desc: "Know how many calls are allowed per minute so your app can plan for it." },
    ],
  },
  {
    title: "MCP and tools",
    desc: "Let the AI use real tools",
    items: [
      { name: "Connect MCP servers", desc: "Add a server by URL — DOPIE connects and reads the tools it exposes." },
      { name: "Control each tool", desc: "Enable or disable individual tools depending on what you want the AI to do." },
      { name: `A catalogue of ${API_COUNT.toLocaleString()} APIs`, desc: "Search public APIs by category and connect straight away." },
    ],
  },
];

const KH: Group[] = [
  {
    title: "សន្ទនា និងបង្កាត់សារ",
    desc: "អ្វីដែលអ្នកធ្វើបានរាល់ថ្ងៃនៅក្នុង Chat",
    items: [
      { name: "សន្ទនាជាភាសាខ្មែរ", desc: "ឆ្លើយតាមភាសាដែលអ្នកសរសេរ ជាមួយភាសាខ្មែរធម្មតា មិនរឹងមាំ។" },
      { name: "Stream បង្ហាញបន្តិចម្តងៗ", desc: "ឃើញចម្លើយភ្លាមៗ ពេល AI កំពុងសរសេរ — មិនចាំវាយអស់ពេល។" },
      { name: "ប្រវត្តិសន្ទនា (Sessions)", desc: "រក្សាទុករាល់ការសន្ទនា ត្រឡប់មកបន្តវិញបានគ្រប់ពេល។" },
      { name: "ជ្រើសម៉ូដែល AI", desc: "ប្តូររវាងម៉ូដែលលឿន និងម៉ូដែលឆ្លាតជាង តាមការងារ។" },
      { name: "ភ្ជាប់រាល់ឯកសារ", desc: "ផ្ញើរូបភាព ឬ PDF ហើយសួរពីខ្លឹមសារវាបានភ្លាម។" },
      { name: "កែសម្រួល និងចម្លងចម្លើយ", desc: "ចម្លង, ចាប់ផ្តើមឡើងវិញ ឬសួរបន្តពីចម្លើយចាស់។" },
    ],
  },
  {
    title: "ចងចាំ និងភាពផ្ទាល់ខ្លួន",
    desc: "DOPIE ដឹងអ្វីដែលសំខាន់សម្រាប់អ្នក",
    items: [
      { name: "Memory (ការចងចាំ)", desc: "រក្សាទុកព័ត៌មានសំខាន់ៗ ដើម្បីឆ្លើយបានត្រូវចិត្តនៅពេលក្រោយ។" },
      { name: "គ្រប់គ្រងការចងចាំ", desc: "មើល លុប ឬបិទការចងចាំបានគ្រប់ពេលនៅ Settings។" },
      { name: "ប្រវត្តិរូបអ្នកប្រើ", desc: "ឈ្មោះ ភាសា និងចំណង់ចំណូលចិត្ត ត្រូវបានយកមកប្រើក្នុងចម្លើយ។" },
      { name: "វចនានុក្រមពាក្យខ្មែរ", desc: "ពាក្យខ្មែរ អត្ថន័យ និងការប្រើប្រាស់ ជួយឲ្យ AI យល់ភាសាកាន់តែជ្រៅ។" },
    ],
  },
  {
    title: "Telegram និង Bot",
    desc: "យក DOPIE ទៅដាក់ក្នុង Telegram",
    items: [
      { name: "បង្កើត bot ផ្ទាល់ខ្លួន", desc: "ភ្ជាប់ bot ដោយបញ្ចូល token ពី @BotFather — មិនចាំបាច់សរសេរកូដ។" },
      { name: "Code ភ្ជាប់ bot ៦ ខ្ទង់", desc: "ផ្ញើ code ទៅអតិថិជនរបស់អ្នក — គេភ្ជាប់ bot បានក្នុង ២ នាទី។" },
      { name: "ប្រើបានតែម្តង · ២៤ ម៉ោង", desc: "Code មួយភ្ជាប់បានតែ ១ bot ហើយផុតកំណត់ក្នុង ២៤ ម៉ោង។" },
      { name: "ឆ្លើយតបពាក្យសុំតាម Telegram", desc: "អ្នកបំពេញ form ហើយអ្នកឆ្លើយតប — ចម្លើយទៅដល់គេជា message។" },
      { name: "គ្រប់គ្រង bot ទាំងអស់", desc: "មើល bot ដែលបានភ្ជាប់ ស្ថានភាព និងបិទ/បើកបានពីផ្ទាំងគ្រប់គ្រង។" },
    ],
  },
  {
    title: "អ្នកអភិវឌ្ឍន៍ (API)",
    desc: "សម្រាប់អ្នកចង់ភ្ជាប់ DOPIE ទៅកម្មវិធីផ្សេង",
    items: [
      { name: "API Keys", desc: "បង្កើត, បិទ, បើក និងលុប key ក្នុងផ្ទាំងគ្រប់គ្រងផ្ទាល់ខ្លួន។" },
      { name: "Playground", desc: "សាកល្បង endpoint ដោយចុចប៊ូតុង មិនចាំបាច់សរសេរកូដ។" },
      { name: "Docs ពេញលេញ", desc: "ឧទាហរណ៍ curl, TypeScript និង Python សម្រាប់រាល់ endpoint។" },
      { name: "តាមដានការប្រើប្រាស់", desc: "មើល log, status, latency និងចំនួនការហៅក្នុង Dashboard។" },
      { name: "Rate limit ច្បាស់លាស់", desc: "ដឹងចំនួនការហៅក្នុងមួយនាទី ដើម្បីរៀបចំកម្មវិធីបានល្អ។" },
    ],
  },
  {
    title: "MCP និងឧបករណ៍",
    desc: "ឲ្យ AI ប្រើឧបករណ៍ពិតៗ",
    items: [
      { name: "ភ្ជាប់ MCP servers", desc: "បន្ថែម server ដោយ URL — DOPIE ភ្ជាប់ និងអានឧបករណ៍ដែលមាន។" },
      { name: "គ្រប់គ្រងឧបករណ៍", desc: "បើក/បិទឧបករណ៍មួយៗ តាមអ្វីដែលអ្នកចង់ឲ្យ AI ប្រើ។" },
      { name: `បណ្ណាល័យ API ${API_COUNT.toLocaleString()}`, desc: "ស្វែងរក API សាធារណៈតាមប្រភេទ និងភ្ជាប់បានភ្លាម។" },
    ],
  },
];

const PAGE = {
  en: {
    badge: "All features",
    h1: "Everything DOPIE can do — laid out plainly",
    intro: "Each feature is grouped so you can see at a glance where it lives and what it does.",
    compareTitle: "Compare by account type",
    compareDesc: "The free account is instant — just sign up with a username.",
    colFeature: "Feature",
    cols: ["No account", "Free account", "Admin"],
    rows: ["AI chat", "Memory", "Telegram bot", "API key + Developer"],
    note: "Admin is for system administrators only — it adds user management, every log, and every bot.",
    ctaTitle: "Want to try it?",
    ctaDesc: "Open the chat and type what you want to know — or create an account to keep memory and bots.",
    cta1: "Open chat",
    cta2: "See pricing",
  },
  kh: {
    badge: "មុខងារទាំងអស់",
    h1: "អ្វីៗដែល DOPIE ធ្វើបាន — មើលឃើញគ្រប់យ៉ាង",
    intro: "រាល់មុខងារត្រូវបានរៀបចំជាក្រុម ឲ្យអ្នកដឹងភ្លាមថាវានៅឯណា និងធ្វើអ្វីបានខ្លះ។",
    compareTitle: "ប្រៀបធៀបតាមប្រភេទគណនី",
    compareDesc: "គណនីឥតគិតថ្លៃបានភ្លាមៗ — គ្រាន់តែចុះឈ្មោះដោយ username។",
    colFeature: "មុខងារ",
    cols: ["គ្មានគណនី", "គណនីឥតគិតថ្លៃ", "Admin"],
    rows: ["សន្ទនា AI", "ការចងចាំ (Memory)", "Telegram bot", "API key + Developer"],
    note: "Admin គឺសម្រាប់អ្នកគ្រប់គ្រងប្រព័ន្ធប៉ុណ្ណោះ — មានមុខងារបន្ថែមដូចជា គ្រប់គ្រងអ្នកប្រើ, មើល log ទាំងអស់ និងគ្រប់គ្រង bot ទាំងអស់។",
    ctaTitle: "ចង់សាកល្បងទេ?",
    ctaDesc: "បើក Chat ហើយសរសេរអ្វីដែលអ្នកចង់ដឹង — ឬបង្កើតគណនីដើម្បីរក្សាទុកការចងចាំ និង bot។",
    cta1: "បើក Chat",
    cta2: "មើលតម្លៃ",
  },
} as const;

/* rows: chat, memory, bot, api — per account type */
const TICKS: boolean[][] = [
  [true, true, true],
  [false, true, true],
  [false, true, true],
  [false, true, true],
];

function Tick({ v }: { v: boolean }) {
  return v ? (
    <Check className="mx-auto h-4 w-4 text-emerald-600" />
  ) : (
    <X className="mx-auto h-4 w-4 text-neutral-300" />
  );
}

export default function FeaturesPage() {
  const { lang } = useLang();
  const groups = lang === "kh" ? KH : EN;
  const p = PAGE[lang];

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <PlatformNav active="/platform/features" />

      <div className="border-b border-neutral-200/70 bg-gradient-to-b from-neutral-50 to-white">
        <div className="mx-auto max-w-6xl px-4 py-12 md:px-8 md:py-16">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-3 py-1 text-[11px] font-semibold text-white">
            {p.badge}
          </span>
          <h1 className="mt-4 max-w-2xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            {p.h1}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-neutral-600 sm:text-base">{p.intro}</p>
        </div>
      </div>

      <main className="mx-auto max-w-6xl space-y-14 px-4 py-12 md:px-8">
        {groups.map((g) => (
          <section key={g.title}>
            <div className="mb-5 border-l-2 border-[#D97757] pl-3">
              <h2 className="text-lg font-bold tracking-tight">{g.title}</h2>
              <p className="mt-0.5 text-xs text-neutral-500">{g.desc}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.map((it) => (
                <div
                  key={it.name}
                  className="rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-emerald-50 text-emerald-700">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <h3 className="text-[13px] font-semibold tracking-tight">{it.name}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-neutral-500">{it.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}

        {/* comparison */}
        <section>
          <div className="mb-5">
            <h2 className="text-lg font-bold tracking-tight">{p.compareTitle}</h2>
            <p className="mt-0.5 text-xs text-neutral-500">{p.compareDesc}</p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-100 bg-neutral-50/70 text-[11px] uppercase tracking-wide text-neutral-500">
                    <th className="whitespace-nowrap px-5 py-3 font-medium">{p.colFeature}</th>
                    {p.cols.map((c) => (
                      <th key={c} className="whitespace-nowrap px-5 py-3 text-center font-medium">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-50">
                  {p.rows.map((row, i) => (
                    <tr key={row} className="hover:bg-neutral-50/60">
                      <td className="px-5 py-3 text-[13px] font-medium text-neutral-800">{row}</td>
                      {TICKS[i].map((v, j) => (
                        <td key={j} className="px-5 py-3">
                          <Tick v={v} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-neutral-400">{p.note}</p>
        </section>

        {/* cta */}
        <section className="rounded-3xl bg-neutral-900 px-6 py-10 text-center text-white md:px-12">
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{p.ctaTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-neutral-300">{p.ctaDesc}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-neutral-900 hover:bg-neutral-100"
            >
              {p.cta1}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/platform/pricing"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
            >
              {p.cta2}
            </Link>
          </div>
        </section>
      </main>

      <PlatformFooter />
    </div>
  );
}
