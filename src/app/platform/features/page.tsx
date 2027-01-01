import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Brain,
  Check,
  Cpu,
  Database,
  FileText,
  Image as ImageIcon,
  Key,
  Link2,
  MessageSquare,
  Plug,
  Puzzle,
  Search,
  Shield,
  Users,
  X,
} from "lucide-react";
import { PlatformFooter, PlatformNav } from "@/components/PlatformNav";
import { API_COUNT } from "../_data";

export const metadata = {
  title: 'មុខងារទាំងអស់ — DOPIE Platform',
  description: 'មើលគ្រប់មុខងាររបស់ DOPIE៖ សន្ទនា, Memory, Telegram bot, API, MCP និងបណ្ណាល័យ API សាធារណៈ។',
};


const GROUPS: {
  title: string;
  desc: string;
  items: { name: string; desc: string }[];
}[] = [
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

const PLANS = [
  { name: "គ្មានគណនី", chat: true, memory: false, bot: false, api: false, note: "សាកល្បងបានមួយចំនួន" },
  { name: "គណនីឥតគិតថ្លៃ", chat: true, memory: true, bot: true, api: true, note: "គ្រប់មុខងារមូលដ្ឋាន" },
  { name: "Admin", chat: true, memory: true, bot: true, api: true, note: "គ្រប់គ្រងអ្នកប្រើ និងប្រព័ន្ធទាំងអស់" },
];

function Tick({ v }: { v: boolean }) {
  return v ? (
    <Check className="mx-auto h-4 w-4 text-emerald-600" />
  ) : (
    <X className="mx-auto h-4 w-4 text-neutral-300" />
  );
}

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <PlatformNav active="/platform/features" />

      <div className="border-b border-neutral-200/70 bg-gradient-to-b from-neutral-50 to-white">
        <div className="mx-auto max-w-6xl px-4 py-12 md:px-8 md:py-16">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-3 py-1 text-[11px] font-semibold text-white">
            មុខងារទាំងអស់
          </span>
          <h1 className="mt-4 max-w-2xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            អ្វីៗដែល DOPIE ធ្វើបាន — មើលឃើញគ្រប់យ៉ាង
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-neutral-600 sm:text-base">
            រាល់មុខងារត្រូវបានរៀបចំជាក្រុម ឲ្យអ្នកដឹងភ្លាមថាវានៅឯណា និងធ្វើអ្វីបានខ្លះ។
          </p>
        </div>
      </div>

      <main className="mx-auto max-w-6xl space-y-14 px-4 py-12 md:px-8">
        {GROUPS.map((g) => (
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
            <h2 className="text-lg font-bold tracking-tight">ប្រៀបធៀបតាមប្រភេទគណនី</h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              គណនីឥតគិតថ្លៃបានភ្លាមៗ — គ្រាន់តែចុះឈ្មោះដោយ username។
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-100 bg-neutral-50/70 text-[11px] uppercase tracking-wide text-neutral-500">
                    <th className="whitespace-nowrap px-5 py-3 font-medium">មុខងារ</th>
                    {PLANS.map((p) => (
                      <th key={p.name} className="whitespace-nowrap px-5 py-3 text-center font-medium">
                        {p.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-50">
                  {[
                    { label: "សន្ទនា AI", key: "chat" as const },
                    { label: "ការចងចាំ (Memory)", key: "memory" as const },
                    { label: "Telegram bot", key: "bot" as const },
                    { label: "API key + Developer", key: "api" as const },
                  ].map((row) => (
                    <tr key={row.label} className="hover:bg-neutral-50/60">
                      <td className="px-5 py-3 text-[13px] font-medium text-neutral-800">{row.label}</td>
                      {PLANS.map((p) => (
                        <td key={p.name} className="px-5 py-3">
                          <Tick v={p[row.key]} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-neutral-400">
            Admin គឺសម្រាប់អ្នកគ្រប់គ្រងប្រព័ន្ធប៉ុណ្ណោះ — មានមុខងារបន្ថែមដូចជា គ្រប់គ្រងអ្នកប្រើ, មើល log ទាំងអស់,
            និងគ្រប់គ្រង bot ទាំងអស់។
          </p>
        </section>

        {/* cta */}
        <section className="rounded-3xl bg-neutral-900 px-6 py-10 text-center text-white md:px-12">
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">ចង់សាកល្បងទេ?</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-neutral-300">
            បើក Chat ហើយសរសេរអ្វីដែលអ្នកចង់ដឹង — ឬបង្កើតគណនីដើម្បីរក្សាទុកការចងចាំ និង bot។
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-neutral-900 hover:bg-neutral-100"
            >
              បើក Chat
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/platform/pricing"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
            >
              មើលតម្លៃ
            </Link>
          </div>
        </section>
      </main>

      <PlatformFooter />
    </div>
  );
}
