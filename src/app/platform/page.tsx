import React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Blocks,
  BookOpen,
  Bot,
  Brain,
  Check,
  Cpu,
  Database,
  FileText,
  Globe,
  Image as ImageIcon,
  Key,
  Layers,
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
import { API_CATEGORIES, API_COUNT, API_CATEGORY_COUNT, API_SAMPLE } from "./_data";

export const metadata = {
  title: 'DOPIE Platform — AI ខ្មែរ, bot, API និង MCP នៅកន្លែងតែមួយ',
  description: 'សន្ទនា AI ជាភាសាខ្មែរ, វិភាគរូបភាព និងឯកសារ, បង្កើត Telegram bot, ភ្ជាប់ MCP និងប្រើ API សាធារណៈរាប់ពាន់ — ទាំងអស់ក្នុងវេទិកាមួយ។',
};


const FEATURES = [
  {
    icon: MessageSquare,
    title: "សន្ទនា AI ជាភាសាខ្មែរ",
    desc: "សួរអ្វីក៏បាន — ឆ្លើយជាភាសាខ្មែរធម្មតា, រក្សាប្រវត្តិសន្ទនា និងចងចាំអ្វីដែលសំខាន់។",
    href: "/",
    cta: "បើក Chat",
  },
  {
    icon: ImageIcon,
    title: "វិភាគរូបភាព និងឯកសារ",
    desc: "ផ្ញើរូបភាព ឬ PDF ហើយ AI អាន សង្ខេប ឬឆ្លើយសំណួរពីវាបានភ្លាម។",
    href: "/platform/features",
    cta: "មើលបន្ថែម",
  },
  {
    icon: Brain,
    title: "ចងចាំអ្វីដែលសំខាន់ (Memory)",
    desc: "DOPIE ចងចាំចំណង់ចំណូលចិត្ត និងព័ត៌មានរបស់អ្នក ដើម្បីឆ្លើយបានកាន់តែត្រូវចិត្ត។",
    href: "/platform/features",
    cta: "មើលបន្ថែម",
  },
  {
    icon: Bot,
    title: "បង្កើត Telegram Bot",
    desc: "ភ្ជាប់ bot ផ្ទាល់ខ្លួនក្នុង ២ នាទី — គ្មាន API key ត្រូវសរសេរកូដ។",
    href: "/connect/bot",
    cta: "ភ្ជាប់ bot",
  },
  {
    icon: Puzzle,
    title: "MCP — ភ្ជាប់ឧបករណ៍ខាងក្រៅ",
    desc: "ភ្ជាប់ MCP server ដើម្បីឲ្យ AI ប្រើឧបករណ៍ពិតៗ — ស្វែងរក, គណនា, អានឯកសារ។",
    href: "/mcp",
    cta: "មើល MCP",
  },
  {
    icon: Search,
    title: `ស្វែងរក API សាធារណៈ ${API_COUNT.toLocaleString()}`,
    desc: `បណ្ណាល័យ API សាធារណៈជាង ${API_CATEGORY_COUNT} ប្រភេទ — ស្វែងរក និងភ្ជាប់បានភ្លាម។`,
    href: "/apis",
    cta: "ស្វែងរក API",
  },
  {
    icon: Key,
    title: "Developer Platform",
    desc: "បង្កើត API key, តាមដានការប្រើប្រាស់, សាកល្បងក្នុង Playground និងអាន Docs ពេញលេញ។",
    href: "/apikey",
    cta: "ទៅ Developer",
  },
  {
    icon: BookOpen,
    title: "វចនានុក្រមពាក្យខ្មែរ",
    desc: "ពាក្យខ្មែរ អត្ថន័យ និងការប្រើប្រាស់ — ជួយឲ្យ AI យល់ភាសាខ្មែរកាន់តែជ្រៅ។",
    href: "/platform/features",
    cta: "មើលបន្ថែម",
  },
];

const STEPS = [
  {
    n: "១",
    title: "បង្កើតគណនី",
    desc: "ចុះឈ្មោះដោយ username និងលេខសម្ងាត់ — មិនចាំបាច់អ៊ីមែល មិនចាំបាច់បង់ប្រាក់។",
    icon: Users,
  },
  {
    n: "២",
    title: "សន្ទនា ឬភ្ជាប់ bot",
    desc: "ចាប់ផ្តើមសន្ទនានៅ Chat ឬភ្ជាប់ Telegram bot ឲ្យគេសួរបានគ្រប់ពេល។",
    icon: MessageSquare,
  },
  {
    n: "៣",
    title: "ប្រើ API និង MCP",
    desc: "បង្កើត API key, ភ្ជាប់ MCP servers និងប្រើ API សាធារណៈដែលមានស្រាប់។",
    icon: Terminal,
  },
];

const TRUST = [
  { icon: Lock, title: "ទិន្នន័យឯកជន", desc: "គណនី និងសន្ទនារបស់អ្នកមិនបង្ហាញឲ្យអ្នកផ្សេងឡើយ។" },
  { icon: Shield, title: "សុវត្ថិភាព", desc: "ពាក្យសម្ងាត់ដាក់លេខកូដ (hash), session មានហត្ថលេខា, rate limit គ្រប់ endpoint។" },
  { icon: Zap, title: "លឿន", desc: "ឆ្លើយតបលឿន ជាមួយម៉ូដែល AI ថ្មីៗ និង stream បង្ហាញបន្តិចម្តងៗ។" },
  { icon: Globe, title: "ភាសាខ្មែរ + អង់គ្លេស", desc: "យល់ភាសាខ្មែរ ហើយឆ្លើយតាមភាសាដែលអ្នកសរសេរ។" },
];

export default function PlatformPage() {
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
              DOPIE Platform · អ្វីៗទាំងអស់នៅកន្លែងតែមួយ
            </span>

            <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-neutral-900 sm:text-5xl">
              AI សម្រាប់ភាសាខ្មែរ
              <br />
              <span className="bg-gradient-to-r from-[#D97757] to-amber-500 bg-clip-text text-transparent">
                ងាយស្រួលប្រើ និងគ្រប់យ៉ាង
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-neutral-600 sm:text-base">
              សន្ទនា, វិភាគរូបភាព និងឯកសារ, ចងចាំអ្វីៗសំខាន់, បង្កើត Telegram bot,
              ភ្ជាប់ឧបករណ៍ MCP និងប្រើ API សាធារណៈជាង {API_COUNT.toLocaleString()} —
              ទាំងអស់នៅក្នុងវេទិកាមួយ ដែលអ្នកអាចមើលឃើញគ្រប់យ៉ាងយ៉ាងច្បាស់។
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-neutral-800"
              >
                ចាប់ផ្តើមឥឡូវ
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/platform/features"
                className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-5 py-3 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-50"
              >
                មើលមុខងារទាំងអស់
              </Link>
              <Link
                href="/platform/pricing"
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-3 text-sm font-semibold text-neutral-600 transition hover:bg-neutral-100"
              >
                តម្លៃ
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <p className="mt-4 text-[11px] text-neutral-400">
              មិនចាំបាច់បញ្ចូលប្រាក់ · គ្មានកាតឥណទាន · មានគណនីក្នុង ៣០ វិនាទី
            </p>
          </div>

          {/* counters */}
          <div className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { label: "API សាធារណៈ", value: API_COUNT.toLocaleString(), icon: Globe },
              { label: "ម៉ូដែល AI", value: "3+", icon: Cpu },
              { label: "ភាសា", value: "ខ្មែរ / អង់គ្លេស", icon: MessageSquare },
              { label: "គិតថ្លៃ", value: "0 រៀល", icon: Zap },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-2xl border border-neutral-200/80 bg-white p-4 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
              >
                <s.icon className="mx-auto mb-2 h-4 w-4 text-[#D97757]" />
                <p className="text-lg font-bold tabular-nums tracking-tight">{s.value}</p>
                <p className="mt-0.5 text-[11px] text-neutral-500">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* features grid */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-8">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold tracking-tight">មានអ្វីគ្រប់យ៉ាង</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-neutral-600">
            គ្រប់មុខងារសំខាន់ៗ រៀបចំល្អ មើលឃើញច្បាស់ និងងាយប្រើ — ចុចលើកាតដើម្បីទៅកាន់វា។
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <Link
              key={f.title}
              href={f.href}
              className="group flex flex-col rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-[0_6px_24px_rgba(16,24,40,0.07)]"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-neutral-900 text-white">
                <f.icon className="h-4.5 w-4.5" />
              </span>
              <h3 className="mt-4 text-sm font-semibold tracking-tight">{f.title}</h3>
              <p className="mt-1.5 flex-1 text-xs leading-relaxed text-neutral-500">{f.desc}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-semibold text-[#D97757]">
                {f.cta}
                <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* how it works */}
      <section className="border-y border-neutral-200/70 bg-neutral-50">
        <div className="mx-auto max-w-6xl px-4 py-16 md:px-8">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold tracking-tight">ចាប់ផ្តើមក្នុង ៣ ជំហាន</h2>
            <p className="mt-2 text-sm text-neutral-600">គ្រាន់តែបើក ហើយសរសេរ — គ្មានអ្វីស្មុគស្មាញ។</p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="relative rounded-2xl border border-neutral-200 bg-white p-6">
                <span className="absolute right-5 top-4 text-4xl font-black tabular-nums text-neutral-100">
                  {s.n}
                </span>
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-700">
                  <s.icon className="h-4.5 w-4.5" />
                </span>
                <h3 className="mt-4 text-sm font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* API catalogue preview */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-8">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-[11px] font-semibold text-sky-700">
              <Blocks className="h-3 w-3" />
              API សាធារណៈ
            </span>
            <h2 className="mt-4 text-2xl font-bold tracking-tight">
              {API_COUNT.toLocaleString()} API ក្នុង {API_CATEGORY_COUNT} ប្រភេទ
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-neutral-600">
              ស្វែងរក API ដែលអ្នកចង់បាន — ពីអាកាសធាតុ, រូបភាព, ទិន្នន័យបើកចំហ
              រហូតដល់ប្រាក់កញ្ចក់ឌីជីថល។ មើលឈ្មោះ, ប្រភេទ, តម្រូវការ auth
              និងតំណភ្ជាប់ផ្ទាល់។
            </p>

            <div className="mt-5 flex flex-wrap gap-1.5">
              {API_CATEGORIES.slice(0, 8).map((c) => (
                <span
                  key={c.name}
                  className="rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-600"
                >
                  {c.name}
                  <span className="ml-1 tabular-nums text-neutral-400">{c.count}</span>
                </span>
              ))}
            </div>

            <Link
              href="/apis"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800"
            >
              ស្វែងរកក្នុងបណ្ណាល័យ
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
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TRUST.map((t) => (
              <div key={t.title} className="rounded-2xl bg-white p-5">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
                  <t.icon className="h-4 w-4" />
                </span>
                <h3 className="mt-3 text-sm font-semibold">{t.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-neutral-500">{t.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* cta */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-neutral-900 px-6 py-12 text-center text-white md:px-12">
          <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-[#D97757]/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-14 -left-6 h-48 w-48 rounded-full bg-sky-500/20 blur-3xl" />

          <h2 className="relative text-2xl font-bold tracking-tight sm:text-3xl">
            សាកល្បង DOPIE ឥឡូវនេះ
          </h2>
          <p className="relative mx-auto mt-3 max-w-lg text-sm leading-relaxed text-neutral-300">
            គ្មានថ្លៃ, គ្មានកាតឥណទាន — បើក Chat ហើយសរសេរអ្វីដែលអ្នកចង់ដឹង។
          </p>

          <div className="relative mt-7 flex flex-wrap justify-center gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-neutral-900 hover:bg-neutral-100"
            >
              បើក Chat
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
            >
              ចូលប្រើប្រាស់
            </Link>
            <Link
              href="/request"
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-3 text-sm font-semibold text-neutral-300 hover:text-white"
            >
              បំពេញពាក្យសុំ
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <PlatformFooter />
    </div>
  );
}
