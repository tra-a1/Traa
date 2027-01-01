"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Send, ShieldAlert } from "lucide-react";

/**
 * /request — the public form ("បំពេញពាក្យសុំ").
 *
 * No account needed: a visitor writes what they need, optionally adds a phone /
 * username and their Telegram id or @username. The submission lands in the King
 * panel; admin answers it there and the answer is sent to them by the Telegram
 * bot. If they leave a Telegram address they get the reply as a chat message.
 */

const KINDS = [
  { id: "request", label: "ស្នើសុំទូទៅ" },
  { id: "support", label: "ជំនួយបច្ចេកទេស" },
  { id: "bot", label: "ចង់បាន bot" },
  { id: "account", label: "បញ្ហាគណនី" },
  { id: "other", label: "ផ្សេងៗ" },
];

const MAX = 3000;

export default function RequestPage() {
  const [kind, setKind] = useState("request");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [telegram, setTelegram] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ message: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, name, contact, telegram, message }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setError(data?.error || "ផ្ញើមិនបានទេ។ សូមព្យាយាមម្តងទៀត។");
        return;
      }
      setDone({ message: data.message || "បានទទួលពាក្យសុំហើយ។" });
      setMessage("");
      setTelegram("");
      setContact("");
      setName("");
    } catch {
      setError("បណ្តាញមានបញ្ហា។ សូមព្យាយាមម្តងទៀត។");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="border-b border-neutral-200 bg-white px-4 py-4 md:px-8">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-black text-sm font-bold text-white">
              T
            </span>
            <span className="text-base font-bold tracking-tight">DOPIE</span>
          </Link>
          <span className="text-xs font-medium text-neutral-500">បំពេញពាក្យសុំ</span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 md:px-8">
        {done ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-9 w-9 text-emerald-600" />
            <h1 className="text-lg font-bold text-emerald-900">បានផ្ញើរួចរាល់ ✅</h1>
            <p className="mt-2 text-sm text-emerald-800">{done.message}</p>
            <p className="mt-3 text-xs text-emerald-700">
              Admin ឆ្លើយតបមកអ្នកតាម Telegram។ អ្នកក៏អាចផ្ញើម្តងទៀតបានគ្រប់ពេល។
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setDone(null)}
                className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-sm font-semibold text-emerald-800"
              >
                បំពេញម្តងទៀត
              </button>
              <Link
                href="/"
                className="rounded-xl bg-black px-4 py-2 text-sm font-semibold text-white"
              >
                ត្រឡប់ទៅ Chat
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h1 className="text-2xl font-bold tracking-tight">បំពេញពាក្យសុំ</h1>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                សរសេរអ្វីដែលអ្នកចង់សុំ ឬបញ្ហាដែលអ្នកជួប។ Admin នឹងឃើញវា ហើយឆ្លើយតបមកអ្នកវិញតាម{" "}
                <strong>Telegram</strong> បើអ្នកដាក់ Telegram id ឬ @username។
                មិនចាំបាច់បង្កើតគណនីទេ។
              </p>
            </div>

            <form
              onSubmit={submit}
              className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-6"
            >
              <div>
                <label className="mb-2 block text-xs font-medium text-neutral-700">ប្រភេទ</label>
                <div className="flex flex-wrap gap-1.5">
                  {KINDS.map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => setKind(k.id)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                        kind === k.id
                          ? "bg-black text-white"
                          : "border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400"
                      }`}
                    >
                      {k.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-700">
                    ឈ្មោះ <span className="text-neutral-400">(ស្រេចចិត្ត)</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="ឈ្មោះរបស់អ្នក"
                    className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-700">
                    ទូរស័ព្ទ / អ៊ីមែល <span className="text-neutral-400">(ស្រេចចិត្ត)</span>
                  </label>
                  <input
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="012 345 678 ឬ you@mail.com"
                    className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-black"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-700">
                  Telegram <span className="text-neutral-400">(ស្រេចចិត្ត — ដើម្បីទទួលការឆ្លើយតប)</span>
                </label>
                <input
                  type="text"
                  value={telegram}
                  onChange={(e) => setTelegram(e.target.value)}
                  placeholder="123456789 ឬ @yourname"
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-black"
                />
                <p className="mt-1.5 text-[11px] text-neutral-500">
                  ដាក់ Telegram id (លេខ) ឬ @username។ Admin នឹងផ្ញើចម្លើយមកអ្នកជា message។
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-700">
                  ពាក្យសុំ / បញ្ហា <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={6}
                  maxLength={MAX}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="សរសេរបានយូរតាមចិត្ត..."
                  className="w-full resize-y rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-black"
                />
                <p className="mt-1 text-right text-[11px] text-neutral-400">
                  {message.length}/{MAX}
                </p>
              </div>

              {error && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-red-600">
                  <ShieldAlert className="h-3.5 w-3.5" /> {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy || message.trim().length < 3}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-black py-3 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {busy ? "កំពុងផ្ញើ..." : "ផ្ញើពាក្យសុំ"}
              </button>

              <p className="text-center text-[11px] text-neutral-500">
                ឬក៏វាយ <span className="font-mono">/request &lt;ពាក្យសុំ&gt;</span> នៅក្នុង Telegram bot ក៏បានដែរ។
              </p>
            </form>
          </>
        )}
      </main>
    </div>
  );
}
