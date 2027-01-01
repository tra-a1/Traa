import React from "react";
import Link from "next/link";
import { ArrowRight, Check, Minus, Sparkles } from "lucide-react";
import { PlatformFooter, PlatformNav } from "@/components/PlatformNav";
import { API_COUNT } from "../_data";

export const metadata = {
  title: 'តម្លៃ — DOPIE Platform',
  description: 'DOPIE ប្រើបានដោយឥតគិតថ្លៃ។ មើលកញ្ចប់ និងសំណួរញឹកញាប់។',
};


const TIERS = [
  {
    name: "ឥតគិតថ្លៃ",
    price: "0",
    unit: "រៀល / ខែ",
    tagline: "សម្រាប់អ្នកចង់សាកល្បង និងប្រើប្រចាំថ្ងៃ",
    cta: "ចាប់ផ្តើមប្រើ",
    href: "/",
    highlight: true,
    features: [
      "សន្ទនា AI ជាភាសាខ្មែរ",
      "រក្សាទុកប្រវត្តិសន្ទនា",
      "ការចងចាំ (Memory)",
      "ភ្ជាប់រូបភាព និងឯកសារ",
      "Telegram bot ១ ឬច្រើន",
      "API key + Playground",
      "បណ្ណាល័យ API " + API_COUNT.toLocaleString(),
    ],
    missing: [],
  },
  {
    name: "អ្នកអភិវឌ្ឍន៍",
    price: "ស្នើសុំ",
    unit: "",
    tagline: "សម្រាប់ក្រុមការងារ ឬកម្មវិធីដែលត្រូវការការហៅច្រើន",
    cta: "បំពេញពាក្យសុំ",
    href: "/request",
    highlight: false,
    features: [
      "អ្វីៗទាំងអស់ក្នុងកញ្ចប់ឥតគិតថ្លៃ",
      "ការគាំទ្រផ្ទាល់ពី admin",
      "កំណត់ rate limit តាមការងារ",
      "ជំនួយភ្ជាប់ MCP និង API",
      "គណនីបន្ថែមសម្រាប់ក្រុម",
    ],
    missing: [],
  },
  {
    name: "អង្គភាព",
    price: "ទាក់ទង",
    unit: "",
    tagline: "សម្រាប់សាលា ក្រុមហ៊ុន ឬអង្គការ",
    cta: "ទាក់ទង admin",
    href: "/request",
    highlight: false,
    features: [
      "អ្វីៗទាំងអស់ក្នុងកញ្ចប់អ្នកអភិវឌ្ឍន៍",
      "គ្រប់គ្រងអ្នកប្រើក្នុងអង្គភាព",
      "ម៉ូដែល AI តាមការស្នើសុំ",
      "ការបណ្តុះបណ្តាលប្រើប្រាស់",
    ],
    missing: [],
  },
];

const FAQ = [
  {
    q: "តើត្រូវចំណាយប្រាក់ទេ?",
    a: "គ្មានទេ — គណនីឥតគិតថ្លៃប្រើបានគ្រប់មុខងារមូលដ្ឋាន។ កញ្ចប់ខ្ពស់ជាងនេះសម្រាប់អង្គភាពដែលត្រូវការការគាំទ្រពិសេស។",
  },
  {
    q: "តើត្រូវការអ៊ីមែល ឬកាតឥណទានទេ?",
    a: "មិនទេ។ ចុះឈ្មោះដោយ username និងលេខសម្ងាត់ ហើយចាប់ផ្តើមបានភ្លាម។",
  },
  {
    q: "តើអាចប្រើដោយមិនបង្កើតគណនីបានទេ?",
    a: "បាន — បើក Chat ហើយសន្ទនាបានភ្លាម។ ប៉ុន្តែគណនីជួយរក្សាទុកប្រវត្តិ ការចងចាំ និង API key។",
  },
  {
    q: "តើ Telegram bot ត្រូវបង់ថ្លៃបន្ថែមទេ?",
    a: "មិនទេ។ ភ្ជាប់ bot ផ្ទាល់ខ្លួនបានដោយបញ្ចូល token ពី @BotFather ហើយគ្រប់គ្រងវាពីផ្ទាំងគ្រប់គ្រង។",
  },
  {
    q: "តើទិន្នន័យរបស់ខ្ញុំមានសុវត្ថិភាពទេ?",
    a: "បាទ — ពាក្យសម្ងាត់ដាក់លេខកូដ (hash), session មានហត្ថលេខា និងមាន rate limit លើគ្រប់ endpoint សំខាន់។ ទិន្នន័យរបស់អ្នកមិនបង្ហាញឲ្យអ្នកផ្សេងឡើយ។",
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <PlatformNav active="/platform/pricing" />

      <div className="border-b border-neutral-200/70 bg-gradient-to-b from-neutral-50 to-white">
        <div className="mx-auto max-w-6xl px-4 py-12 text-center md:px-8 md:py-16">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
            <Sparkles className="h-3 w-3" />
            ចាប់ផ្តើមដោយឥតគិតថ្លៃ
          </span>
          <h1 className="mx-auto mt-4 max-w-2xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            តម្លៃសាមញ្ញ — ច្បាស់លាស់ គ្មានលាក់ការពិត
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-neutral-600 sm:text-base">
            ប្រើ DOPIE ដោយឥតគិតថ្លៃ។ បើអ្នកត្រូវការការគាំទ្រពិសេស ឬប្រើសម្រាប់អង្គភាព
            សូមបំពេញពាក្យសុំ ហើយ admin នឹងទាក់ទងមកវិញតាម Telegram។
          </p>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-12 md:px-8">
        <div className="grid gap-4 lg:grid-cols-3">
          {TIERS.map((t) => (
            <div
              key={t.name}
              className={`flex flex-col rounded-3xl border p-6 ${
                t.highlight
                  ? "border-neutral-900 bg-neutral-900 text-white shadow-[0_12px_40px_rgba(16,24,40,0.16)]"
                  : "border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className={`text-sm font-semibold ${t.highlight ? "text-white" : "text-neutral-900"}`}>
                  {t.name}
                </h2>
                {t.highlight && (
                  <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-white">
                    ពេញនិយម
                  </span>
                )}
              </div>

              <p className="mt-5 flex items-baseline gap-1.5">
                <span className="text-3xl font-bold tabular-nums tracking-tight">{t.price}</span>
                {t.unit && (
                  <span className={`text-xs ${t.highlight ? "text-neutral-300" : "text-neutral-500"}`}>
                    {t.unit}
                  </span>
                )}
              </p>

              <p className={`mt-1.5 text-xs ${t.highlight ? "text-neutral-300" : "text-neutral-500"}`}>
                {t.tagline}
              </p>

              <ul className="mt-6 flex-1 space-y-2.5">
                {t.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-xs">
                    <Check
                      className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                        t.highlight ? "text-emerald-400" : "text-emerald-600"
                      }`}
                    />
                    <span className={t.highlight ? "text-neutral-200" : "text-neutral-700"}>{f}</span>
                  </li>
                ))}
              </ul>

              <Link
                href={t.href}
                className={`mt-7 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  t.highlight
                    ? "bg-white text-neutral-900 hover:bg-neutral-100"
                    : "bg-neutral-900 text-white hover:bg-neutral-800"
                }`}
              >
                {t.cta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-neutral-400">
          <Minus className="h-3 w-3" />
          គ្មានការចំណាយលាក់ការពិត · អាចប្តូរកញ្ចប់បានគ្រប់ពេល
        </p>

        <section className="mt-16">
          <h2 className="mb-5 text-center text-xl font-bold tracking-tight">សំណួរញឹកញាប់</h2>
          <div className="mx-auto max-w-3xl divide-y divide-neutral-100 overflow-hidden rounded-2xl border border-neutral-200/80 bg-white">
            {FAQ.map((f) => (
              <details key={f.q} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13px] font-semibold text-neutral-900">
                  {f.q}
                  <span className="text-neutral-400 transition group-open:rotate-45">＋</span>
                </summary>
                <p className="mt-2 text-xs leading-relaxed text-neutral-600">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-14 rounded-3xl border border-neutral-200/80 bg-neutral-50 px-6 py-9 text-center">
          <h2 className="text-lg font-bold tracking-tight">នៅម្នាក់ខ្ញុំមិនច្បាស់?</h2>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-neutral-600">
            សួរបានគ្រប់ពេល — បំពេញពាក្យសុំ ហើយ admin នឹងឆ្លើយតបមកអ្នកវិញតាម Telegram។
          </p>
          <Link
            href="/request"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800"
          >
            បំពេញពាក្យសុំ
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </main>

      <PlatformFooter />
    </div>
  );
}
