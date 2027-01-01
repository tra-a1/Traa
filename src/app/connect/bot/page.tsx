"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { Bot, CheckCircle2, Copy, ExternalLink, ShieldAlert } from "lucide-react";

/**
 * /connect/bot  (optionally ?invite=<code>)
 *
 * The page an admin hands to someone: enter the 6-character code admin gave
 * you, create your DOPIE account if needed, then paste the token from
 * @BotFather. A code is single-use: one code connects exactly one bot and
 * expires after 24 hours. Once connected, that bot answers with DOPIE and
 * everything it does is filed under the customer's own account.
 *
 * The link form (?invite=<code>) still works and pre-fills the code, so the
 * same URL can be clicked or typed.
 */
type InviteState = "active" | "revoked" | "expired" | "exhausted" | "unknown";

interface InviteCheck {
  ok: boolean;
  state: InviteState;
  max_uses?: number;
  expires_at?: string | null;
}

interface ConnectedBot {
  bot_username: string | null;
  label: string | null;
  token_masked?: string;
  open?: string | null;
}

const STATE_MESSAGES: Record<InviteState, string> = {
  active: "",
  revoked: "Code នេះត្រូវបានបង្កាត់ចោល។ សូមសុំ code ថ្មីពី admin។",
  expired: "Code នេះផុតកំណត់ហើយ (២៤ ម៉ោង)។ សូមសុំ code ថ្មីពី admin។",
  exhausted: "Code នេះត្រូវបានប្រើរួចហើយ — ភ្ជាប់បានតែ ១ bot ប៉ុណ្ណោះ។ សូមសុំ code ថ្មីពី admin។",
  unknown: "Code នេះមិនត្រឹមត្រូវទេ។",
};

function Shell({ children }: { children: React.ReactNode }) {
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
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500">
            <Bot className="h-4 w-4" /> Telegram bot
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10 md:px-8">{children}</main>
    </div>
  );
}

const CODE_LEN = 6;

function cleanCode(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9]/g, "").toLowerCase().slice(0, CODE_LEN);
}

function ConnectInner() {
  const searchParams = useSearchParams();
  const fromLink = cleanCode(searchParams?.get("invite") || "");

  const [code, setCode] = useState(fromLink);
  const [check, setCheck] = useState<InviteCheck | null>(null);
  const [checking, setChecking] = useState(false);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [username, setUsername] = useState("");

  const [token, setToken] = useState("");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [bot, setBot] = useState<ConnectedBot | null>(null);

  const checkCode = useCallback(async (value: string) => {
    const clean = cleanCode(value);
    setError("");
    if (clean.length !== CODE_LEN) {
      setCheck(null);
      return;
    }
    setChecking(true);
    setCheck(null);
    try {
      const res = await fetch("/api/connect/invite?code=" + encodeURIComponent(clean));
      const data = (await res.json().catch(() => ({}))) as InviteCheck;
      setCheck({
        ok: Boolean(data.ok),
        state: (data.state as InviteState) || "unknown",
        max_uses: data.max_uses,
        expires_at: data.expires_at,
      });
      if (data.ok) {
        // Only ask who is signed in once the code is good, so a bad code never
        // shows a signup form.
        const meRes = await fetch("/api/auth/me");
        if (meRes.ok) {
          const me = await meRes.json();
          if (me?.user?.userId) {
            setSignedIn(true);
            setUsername(String(me.user.username || me.user.name || ""));
            return;
          }
        }
        setSignedIn(false);
      }
    } catch {
      setCheck({ ok: false, state: "unknown" });
    } finally {
      setChecking(false);
    }
  }, []);

  // A link with a full code checks itself; a bare /connect/bot waits for typing.
  useEffect(() => {
    if (fromLink.length === CODE_LEN) checkCode(fromLink);
  }, [fromLink, checkCode]);

  async function submitCode(e: React.FormEvent) {
    e.preventDefault();
    if (code.length !== CODE_LEN) {
      setError("Code មាន ៦ ខ្ទង់។");
      return;
    }
    await checkCode(code);
  }

  async function connect(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/connect/bot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invite: code, token: token.trim(), label }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setError(data?.error || "ភ្ជាប់ bot បរាជ័យ។");
        return;
      }
      setBot({ ...(data.bot || {}), open: data.open || null, token_masked: data.bot?.token_masked });
      setToken("");
    } catch {
      setError("បណ្តាញមានបញ្ហា។ សូមព្យាយាមម្តងទៀត។");
    } finally {
      setBusy(false);
    }
  }

  if (checking) {
    return (
      <Shell>
        <p className="py-20 text-center text-sm text-neutral-500">កំពុងពិនិត្យ code...</p>
      </Shell>
    );
  }

  const codeForm = (
    <form onSubmit={submitCode} className="rounded-2xl border border-neutral-200 bg-white p-6">
      <label htmlFor="code" className="mb-1.5 block text-xs font-medium text-neutral-700">
        Code ភ្ជាប់ bot (៦ ខ្ទង់)
      </label>
      <div className="flex gap-2">
        <input
          id="code"
          type="text"
          value={code}
          onChange={(e) => setCode(cleanCode(e.target.value))}
          maxLength={CODE_LEN}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="a7k2m9"
          className="w-full rounded-xl border border-neutral-200 px-3.5 py-3 text-center font-mono text-2xl font-bold tracking-[0.35em] outline-none focus:border-black"
        />
        <button
          type="submit"
          disabled={checking || code.length !== CODE_LEN}
          className="shrink-0 rounded-xl bg-black px-5 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-40"
        >
          {checking ? "..." : "បន្ត"}
        </button>
      </div>
      <p className="mt-2 text-[11px] text-neutral-500">
        Code ប្រើបានតែម្តង ហើយផុតកំណត់ក្នុង ២៤ ម៉ោង។ ភ្ជាប់ bot បានតែ ១ ប៉ុណ្ណោះ។
      </p>
    </form>
  );

  if (!check) {
    return (
      <Shell>
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold tracking-tight">ភ្ជាប់ bot Telegram របស់អ្នក</h1>
          <p className="mt-2 text-sm text-neutral-600">
            បញ្ចូល code ដែល admin ផ្តល់ឱ្យ។ បន្ទាប់មកអ្នកនឹងបញ្ចូល token bot ពី @BotFather។
          </p>
        </div>
        {codeForm}
        {error && <p className="mt-3 text-center text-xs font-medium text-red-600">{error}</p>}
      </Shell>
    );
  }

  if (check.state !== "active") {
    return (
      <Shell>
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <ShieldAlert className="mx-auto mb-3 h-8 w-8 text-red-500" />
          <h1 className="text-base font-bold text-red-900">Code នេះប្រើមិនបានទេ</h1>
          <p className="mt-2 text-sm text-red-800">
            {STATE_MESSAGES[check.state || "unknown"]}
          </p>
        </div>
        {codeForm}
      </Shell>
    );
  }

  if (bot) {
    return (
      <Shell>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
          <CheckCircle2 className="mx-auto mb-3 h-8 w-8 text-emerald-600" />
          <h1 className="text-lg font-bold text-emerald-900">Bot របស់អ្នកភ្ជាប់រួចរាល់ ✅</h1>
          <p className="mt-2 text-sm text-emerald-800">
            ឥឡូវនេះ bot <strong>@{bot.bot_username || "your bot"}</strong> នឹងឆ្លើយដូច dopieGPT។
            សារទាំងអស់នឹងបង្ហាញក្នុងគណនី DOPIE របស់អ្នក។
          </p>
          <p className="mt-2 text-xs text-emerald-700">
            Code <span className="font-mono font-semibold">{code}</span> ត្រូវបានប្រើហើយ — ប្រើបានតែម្តងប៉ុណ្ណោះ។
          </p>
          {bot.open && (
            <a
              href={bot.open}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <ExternalLink className="h-4 w-4" /> បើក @{bot.bot_username}
            </a>
          )}
          <p className="mt-4 text-xs text-emerald-700">
            ផ្ញើសារណាមួយទៅ bot នោះ ហើយវានឹងឆ្លើយភ្លាម។ អ្នកអាចមើលប្រវត្តិនៅ <Link href="/" className="underline">DOPIE Chat</Link>។
          </p>
        </div>
      </Shell>
    );
  }

  if (signedIn === false) {
    return (
      <Shell>
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold tracking-tight">ភ្ជាប់ bot Telegram របស់អ្នក</h1>
          <p className="mt-2 text-sm text-neutral-600">
            ជំហានទី ១៖ បង្កើតគណនី DOPIE (ឬចូល)។ បន្ទាប់មកអ្នកនឹងបញ្ចូល token bot ពី @BotFather។
          </p>
        </div>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl border border-neutral-200 bg-white" />}>
          <AuthForm defaultMode="signup" stayOnPage />
        </Suspense>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">ភ្ជាប់ bot Telegram របស់អ្នក</h1>
        <p className="mt-2 text-sm text-neutral-600">
          ចូលជា <strong>@{username}</strong>។ បញ្ចូល token bot ដែលអ្នកបានពី @BotFather ខាងក្រោម។
          មិនចាំបាច់បង្កើត API key ឬកូដអ្វីទេ — bot របស់អ្នកនឹងប្រើខួរក្បាល DOPIE ហើយសារទាំងអស់នឹងនៅក្នុងគណនីអ្នក។
        </p>
      </div>

      <form onSubmit={connect} className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6">
        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-700">Bot token (ពី @BotFather)</label>
          <input
            type="text"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="123456789:AAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-black"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-700">
            ឈ្មោះសម្គាល់ <span className="text-neutral-400">(ស្រេចចិត្ត)</span>
          </label>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Bot សម្រាប់ការងារ"
            className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm outline-none focus:border-black"
          />
        </div>

        {error && <p className="text-xs font-medium text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={busy || !token.trim()}
          className="w-full rounded-xl bg-black py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-50"
        >
          {busy ? "កំពុងភ្ជាប់..." : "ភ្ជាប់ bot"}
        </button>

        <ul className="space-y-1.5 pt-1 text-xs text-neutral-500">
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-400" />
            បើក @BotFather → /newbot → ចម្លង token
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-400" />
            Token ត្រូវបានលាក់ និងរក្សាទុកដោយសុវត្ថិភាព — គ្មាននរណាម្នាក់ឃើញវាទេ
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-400" />
            អ្នកអាចផ្តាច់ bot វិញបានគ្រប់ពេល
          </li>
        </ul>
      </form>

      <p className="mt-6 text-center text-xs text-neutral-500">
        <Copy className="mr-1 inline h-3.5 w-3.5" />
        ត្រឡប់ទៅ <Link href="/" className="underline">DOPIE Chat</Link>
      </p>
    </Shell>
  );
}

export default function ConnectBotPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-neutral-50" />}>
      <ConnectInner />
    </Suspense>
  );
}
