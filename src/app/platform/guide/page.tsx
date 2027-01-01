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

export const metadata = {
  title: 'របៀបប្រើ — DOPIE Platform',
  description: 'របៀបប្រើ DOPIE ជា ៦ ជំហានខ្លីៗ — គណនី, Chat, Telegram bot, API key, MCP និង API សាធារណៈ។',
};


const STEPS: {
  n: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  body: string;
  bullets: string[];
  link?: { href: string; label: string };
}[] = [
  {
    n: "១",
    title: "បង្កើតគណនី (ឬក៏មិនបង្កើតក៏បាន)",
    icon: Users,
    body: "បើកទំព័រ Chat ហើយសរសេរបានភ្លាម — មិនចាំបាច់គណនីទេ។ ប៉ុន្តែបើអ្នកចង់រក្សាទុកប្រវត្តិសន្ទនា, ការចងចាំ និងបង្កើត API key សូមចុះឈ្មោះ។",
    bullets: [
      "ចូលទៅ /login ហើយជ្រើស \"បង្កើតគណនី\"",
      "ដាក់ username (a-z, 0-9, . _ -) និងលេខសម្ងាត់ ៦ តួរឡើង",
      "គ្មានអ៊ីមែល គ្មានកាតឥណទាន — ចុចបង្កើត ហើយចូលបានភ្លាម",
    ],
    link: { href: "/login", label: "ទៅទំព័រ Login" },
  },
  {
    n: "២",
    title: "សន្ទនាជាមួយ DOPIE",
    icon: MessageSquare,
    body: "សរសេរអ្វីដែលអ្នកចង់សួរ ជាភាសាខ្មែរ ឬអង់គ្លេស។ DOPIE ឆ្លើយតាមភាសាដែលអ្នកសរសេរ ហើយអាចអានរូបភាព និងឯកសារបាន។",
    bullets: [
      "ចុចរូបភាព 📎 ដើម្បីភ្ជាប់រូបភាព ឬ PDF",
      "ប្រវត្តិសន្ទនារក្សាទុកស្វ័យប្រវត្តិ (បើបានចូលគណនី)",
      "ប្តូរម៉ូដែល AI បានពីប្រអប់ជ្រើសរើស ខាងលើប្រអប់សរសេរ",
    ],
    link: { href: "/", label: "បើក Chat" },
  },
  {
    n: "៣",
    title: "ភ្ជាប់ Telegram bot",
    icon: Bot,
    body: "ឲ្យគេសួរ DOPIE តាម Telegram បានគ្រប់ពេល — គ្រាន់តែបញ្ចូល token ពី @BotFather ម្តងគត់។",
    bullets: [
      "បើក @BotFather ក្នុង Telegram → /newbot → ចម្លង token",
      "ចូល /connect/bot → ដាក់ code ៦ ខ្ទង់ (ពី admin) → បញ្ចូល token",
      "ឬបើអ្នកជា admin៖ បង្កើត code នៅ King Panel → Telegram Bots",
      "Code ប្រើបានតែម្តង ហើយផុតកំណត់ក្នុង ២៤ ម៉ោង",
    ],
    link: { href: "/connect/bot", label: "ភ្ជាប់ bot ឥឡូវ" },
  },
  {
    n: "៤",
    title: "បង្កើត API key និងសាកល្បង",
    icon: Key,
    body: "បើអ្នកចង់ភ្ជាប់ DOPIE ទៅកម្មវិធីរបស់អ្នក — បង្កើត key ក្នុង Dashboard ហើយសាកល្បងក្នុង Playground។",
    bullets: [
      "Dashboard → API Keys → បង្កើត key ថ្មី",
      "ចម្លង key ទុកឲ្យបានសុវត្ថិភាព (បង្ហាញតែម្តង)",
      "Playground មានឧទាហរណ៍ curl / TypeScript / Python",
    ],
    link: { href: "/apikey", label: "ទៅ Developer Platform" },
  },
  {
    n: "៥",
    title: "ភ្ជាប់ឧបករណ៍ MCP (ស្រេចចិត្ត)",
    icon: Puzzle,
    body: "MCP អនុញ្ញាតឲ្យ DOPIE ប្រើឧបករណ៍ខាងក្រៅ — ដូចជាស្វែងរកអ៊ីនធឺណិត, អានឯកសារ, ឬគណនា។",
    bullets: [
      "ចូល /mcp ហើយចុច \"បន្ថែម server\"",
      "ដាក់ឈ្មោះ និង URL របស់ MCP server",
      "បើក/បិទឧបករណ៍មួយៗបានតាមចិត្ត",
    ],
    link: { href: "/mcp", label: "មើល MCP" },
  },
  {
    n: "៦",
    title: "ស្វែងរក API សាធារណៈ",
    icon: Search,
    body: "បណ្ណាល័យ API សាធារណៈរាប់ពាន់ រៀបចំតាមប្រភេទ — ស្វែងរក ហើយភ្ជាប់បានភ្លាម។",
    bullets: [
      "វាយពាក្យគន្លឹះ ដូចជា weather, currency, image",
      "ជ្រើសប្រភេទខាងឆ្វេង ដើម្បីបង្រួមលទ្ធផល",
      "ចុចលើឈ្មោះ ដើម្បីបើកគេហទំព័រផ្លូវការ",
    ],
    link: { href: "/apis", label: "ស្វែងរក API" },
  },
];

const TIPS = [
  { icon: Sparkles, title: "សរសេរឲ្យច្បាស់", desc: "ប្រាប់អ្វីដែលអ្នកចង់បាន — ប្រវែង ភាសា និងទម្រង់។" },
  { icon: Shield, title: "កុំចែករំលែកលេខសម្ងាត់", desc: "លេខសម្ងាត់ និង API key គឺសម្រាប់អ្នកតែម្នាក់។" },
  { icon: Terminal, title: "ចាប់ផ្តើមតូច", desc: "សាកល្បងជាមួយសំណួរខ្លីៗ មុននឹងសុំអ្វីធំ។" },
  { icon: Plug, title: "ប្រើ MCP ពេលត្រូវការ", desc: "បើកតែឧបករណ៍ដែលអ្នកប្រើពិតប្រាកដ។" },
];

export default function GuidePage() {
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <PlatformNav active="/platform/guide" />

      <div className="border-b border-neutral-200/70 bg-gradient-to-b from-neutral-50 to-white">
        <div className="mx-auto max-w-6xl px-4 py-12 md:px-8 md:py-16">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-700">
            ណែនាំរបៀបប្រើ
          </span>
          <h1 className="mt-4 max-w-2xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            របៀបប្រើ DOPIE — ពីដំបូងដល់ចប់
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-neutral-600 sm:text-base">
            មាន ៦ ជំហានខ្លីៗ។ ធ្វើតាមម្តងមួយៗ ហើយអ្នកនឹងចេះប្រើគ្រប់មុខងារសំខាន់ៗក្នុងរយៈពេលប៉ុន្មាននាទី។
          </p>
        </div>
      </div>

      <main className="mx-auto max-w-4xl px-4 py-12 md:px-8">
        <ol className="space-y-4">
          {STEPS.map((s) => (
            <li
              key={s.n}
              className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
            >
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-neutral-900 text-base font-bold text-white">
                  {s.n}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold tracking-tight">{s.title}</h2>
                    <s.icon className="h-4 w-4 text-[#D97757]" />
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

                  {s.link && (
                    <Link
                      href={s.link.href}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 transition hover:bg-neutral-50"
                    >
                      {s.link.label}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>

        <section className="mt-14">
          <h2 className="mb-5 text-lg font-bold tracking-tight">ពាក្យណែនាំខ្លីៗ</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {TIPS.map((t) => (
              <div key={t.title} className="rounded-2xl border border-neutral-200/80 bg-neutral-50 p-4">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-white text-neutral-700">
                  <t.icon className="h-4 w-4" />
                </span>
                <h3 className="mt-3 text-[13px] font-semibold">{t.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-neutral-600">{t.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14 rounded-3xl bg-neutral-900 px-6 py-10 text-center text-white">
          <h2 className="text-xl font-bold tracking-tight">មានសំណួរទេ?</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-neutral-300">
            បំពេញពាក្យសុំ — admin នឹងឆ្លើយតបមកអ្នកវិញតាម Telegram។
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <Link
              href="/request"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-neutral-900 hover:bg-neutral-100"
            >
              បំពេញពាក្យសុំ
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
            >
              បើក Chat
            </Link>
          </div>
        </section>
      </main>

      <PlatformFooter />
    </div>
  );
}
