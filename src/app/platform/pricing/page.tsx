"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Check, Minus, Sparkles } from "lucide-react";
import { PlatformFooter, PlatformNav } from "@/components/PlatformNav";
import { useLang } from "../_lang";
import { API_COUNT } from "../_data";

const COPY = {
  en: {
    badge: "Start free",
    h1: "Simple pricing — clear, with nothing hidden",
    intro:
      "Use DOPIE for free. If you need dedicated support, or want it for an organisation, submit a request and an admin will get back to you on Telegram.",
    popular: "Most popular",
    tiers: [
      {
        name: "Free",
        price: "0",
        unit: "per month",
        tagline: "For trying it out and everyday use",
        cta: "Get started",
        features: [
          "Khmer-first AI chat",
          "Saved conversation history",
          "Memory",
          "Images and documents",
          "One or more Telegram bots",
          "API key + Playground",
          `A catalogue of ${API_COUNT.toLocaleString()} APIs`,
        ],
      },
      {
        name: "Developer",
        price: "On request",
        unit: "",
        tagline: "For teams or apps that need a higher volume",
        cta: "Submit a request",
        features: [
          "Everything in the Free tier",
          "Direct support from an admin",
          "Rate limits tuned to your workload",
          "Help wiring up MCP and APIs",
          "Extra accounts for your team",
        ],
      },
      {
        name: "Organisation",
        price: "Contact us",
        unit: "",
        tagline: "For schools, companies and non-profits",
        cta: "Contact an admin",
        features: [
          "Everything in the Developer tier",
          "Manage users inside your organisation",
          "AI models on request",
          "Onboarding and training session",
        ],
      },
    ],
    fine: "No hidden fees · change tiers at any time",
    faqTitle: "Frequently asked questions",
    faq: [
      { q: "Does it cost anything?", a: "No — the free account covers every core feature. The higher tiers are for organisations that need dedicated support." },
      { q: "Do I need an email or a credit card?", a: "No. Sign up with a username and password and start right away." },
      { q: "Can I use it without creating an account?", a: "Yes — open the chat and start talking. An account is what keeps your history, memory and API keys." },
      { q: "Is the Telegram bot an extra cost?", a: "No. Connect your own bot by pasting the token from @BotFather and manage it from the dashboard." },
      { q: "Is my data safe?", a: "Yes — passwords are hashed, sessions are signed and the important endpoints are rate limited. Your data is never shown to anyone else." },
    ],
    helpTitle: "Not sure yet?",
    helpDesc: "Ask any time — submit a request and an admin replies to you on Telegram.",
    helpCta: "Submit a request",
  },
  kh: {
    badge: "ចាប់ផ្តើមដោយឥតគិតថ្លៃ",
    h1: "តម្លៃសាមញ្ញ — ច្បាស់លាស់ គ្មានលាក់ការពិត",
    intro:
      "ប្រើ DOPIE ដោយឥតគិតថ្លៃ។ បើអ្នកត្រូវការការគាំទ្រពិសេស ឬប្រើសម្រាប់អង្គភាព សូមបំពេញពាក្យសុំ ហើយ admin នឹងទាក់ទងមកវិញតាម Telegram។",
    popular: "ពេញនិយម",
    tiers: [
      {
        name: "ឥតគិតថ្លៃ",
        price: "0",
        unit: "រៀល / ខែ",
        tagline: "សម្រាប់អ្នកចង់សាកល្បង និងប្រើប្រចាំថ្ងៃ",
        cta: "ចាប់ផ្តើមប្រើ",
        features: [
          "សន្ទនា AI ជាភាសាខ្មែរ",
          "រក្សាទុកប្រវត្តិសន្ទនា",
          "ការចងចាំ (Memory)",
          "ភ្ជាប់រូបភាព និងឯកសារ",
          "Telegram bot ១ ឬច្រើន",
          "API key + Playground",
          `បណ្ណាល័យ API ${API_COUNT.toLocaleString()}`,
        ],
      },
      {
        name: "អ្នកអភិវឌ្ឍន៍",
        price: "ស្នើសុំ",
        unit: "",
        tagline: "សម្រាប់ក្រុមការងារ ឬកម្មវិធីដែលត្រូវការការហៅច្រើន",
        cta: "បំពេញពាក្យសុំ",
        features: [
          "អ្វីៗទាំងអស់ក្នុងកញ្ចប់ឥតគិតថ្លៃ",
          "ការគាំទ្រផ្ទាល់ពី admin",
          "កំណត់ rate limit តាមការងារ",
          "ជំនួយភ្ជាប់ MCP និង API",
          "គណនីបន្ថែមសម្រាប់ក្រុម",
        ],
      },
      {
        name: "អង្គភាព",
        price: "ទាក់ទង",
        unit: "",
        tagline: "សម្រាប់សាលា ក្រុមហ៊ុន ឬអង្គការ",
        cta: "ទាក់ទង admin",
        features: [
          "អ្វីៗទាំងអស់ក្នុងកញ្ចប់អ្នកអភិវឌ្ឍន៍",
          "គ្រប់គ្រងអ្នកប្រើក្នុងអង្គភាព",
          "ម៉ូដែល AI តាមការស្នើសុំ",
          "ការបណ្តុះបណ្តាលប្រើប្រាស់",
        ],
      },
    ],
    fine: "គ្មានការចំណាយលាក់ការពិត · អាចប្តូរកញ្ចប់បានគ្រប់ពេល",
    faqTitle: "សំណួរញឹកញាប់",
    faq: [
      { q: "តើត្រូវចំណាយប្រាក់ទេ?", a: "គ្មានទេ — គណនីឥតគិតថ្លៃប្រើបានគ្រប់មុខងារមូលដ្ឋាន។ កញ្ចប់ខ្ពស់ជាងនេះសម្រាប់អង្គភាពដែលត្រូវការការគាំទ្រពិសេស។" },
      { q: "តើត្រូវការអ៊ីមែល ឬកាតឥណទានទេ?", a: "មិនទេ។ ចុះឈ្មោះដោយ username និងលេខសម្ងាត់ ហើយចាប់ផ្តើមបានភ្លាម។" },
      { q: "តើអាចប្រើដោយមិនបង្កើតគណនីបានទេ?", a: "បាន — បើក Chat ហើយសន្ទនាបានភ្លាម។ ប៉ុន្តែគណនីជួយរក្សាទុកប្រវត្តិ ការចងចាំ និង API key។" },
      { q: "តើ Telegram bot ត្រូវបង់ថ្លៃបន្ថែមទេ?", a: "មិនទេ។ ភ្ជាប់ bot ផ្ទាល់ខ្លួនបានដោយបញ្ចូល token ពី @BotFather ហើយគ្រប់គ្រងវាពីផ្ទាំងគ្រប់គ្រង។" },
      { q: "តើទិន្នន័យរបស់ខ្ញុំមានសុវត្ថិភាពទេ?", a: "បាទ — ពាក្យសម្ងាត់ដាក់លេខកូដ (hash), session មានហត្ថលេខា និងមាន rate limit លើគ្រប់ endpoint សំខាន់។ ទិន្នន័យរបស់អ្នកមិនបង្ហាញឲ្យអ្នកផ្សេងឡើយ។" },
    ],
    helpTitle: "នៅម្នាក់ខ្ញុំមិនច្បាស់?",
    helpDesc: "សួរបានគ្រប់ពេល — បំពេញពាក្យសុំ ហើយ admin នឹងឆ្លើយតបមកអ្នកវិញតាម Telegram។",
    helpCta: "បំពេញពាក្យសុំ",
  },
} as const;

const TIER_HREFS = ["/", "/request", "/request"];

export default function PricingPage() {
  const { lang } = useLang();
  const c = COPY[lang];

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <PlatformNav active="/platform/pricing" />

      <div className="border-b border-neutral-200/70 bg-gradient-to-b from-neutral-50 to-white">
        <div className="mx-auto max-w-6xl px-4 py-12 text-center md:px-8 md:py-16">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
            <Sparkles className="h-3 w-3" />
            {c.badge}
          </span>
          <h1 className="mx-auto mt-4 max-w-2xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            {c.h1}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-neutral-600 sm:text-base">
            {c.intro}
          </p>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-12 md:px-8">
        <div className="grid gap-4 lg:grid-cols-3">
          {c.tiers.map((t, i) => {
            const highlight = i === 0;
            return (
              <div
                key={t.name}
                className={`flex flex-col rounded-3xl border p-6 ${
                  highlight
                    ? "border-neutral-900 bg-neutral-900 text-white shadow-[0_12px_40px_rgba(16,24,40,0.16)]"
                    : "border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <h2 className={`text-sm font-semibold ${highlight ? "text-white" : "text-neutral-900"}`}>
                    {t.name}
                  </h2>
                  {highlight && (
                    <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-white">
                      {c.popular}
                    </span>
                  )}
                </div>

                <p className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold tabular-nums tracking-tight">{t.price}</span>
                  {t.unit && (
                    <span className={`text-xs ${highlight ? "text-neutral-300" : "text-neutral-500"}`}>
                      {t.unit}
                    </span>
                  )}
                </p>

                <p className={`mt-1.5 text-xs ${highlight ? "text-neutral-300" : "text-neutral-500"}`}>
                  {t.tagline}
                </p>

                <ul className="mt-6 flex-1 space-y-2.5">
                  {t.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs">
                      <Check
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          highlight ? "text-emerald-400" : "text-emerald-600"
                        }`}
                      />
                      <span className={highlight ? "text-neutral-200" : "text-neutral-700"}>{f}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href={TIER_HREFS[i]}
                  className={`mt-7 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    highlight
                      ? "bg-white text-neutral-900 hover:bg-neutral-100"
                      : "bg-neutral-900 text-white hover:bg-neutral-800"
                  }`}
                >
                  {t.cta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            );
          })}
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-neutral-400">
          <Minus className="h-3 w-3" />
          {c.fine}
        </p>

        <section className="mt-16">
          <h2 className="mb-5 text-center text-xl font-bold tracking-tight">{c.faqTitle}</h2>
          <div className="mx-auto max-w-3xl divide-y divide-neutral-100 overflow-hidden rounded-2xl border border-neutral-200/80 bg-white">
            {c.faq.map((f) => (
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
          <h2 className="text-lg font-bold tracking-tight">{c.helpTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-neutral-600">{c.helpDesc}</p>
          <Link
            href="/request"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800"
          >
            {c.helpCta}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </main>

      <PlatformFooter />
    </div>
  );
}
