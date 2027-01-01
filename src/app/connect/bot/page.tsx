"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { Bot, CheckCircle2, Copy, ExternalLink, ShieldAlert } from "lucide-react";

/**
 * /connect/bot?invite=<code>
 *
 * The page an admin hands to someone: "open this, create your account, paste
 * your @BotFather token". Once connected, the customer's own bot answers with
 * DOPIE and everything it does is filed under their DOPIE account (no API key
 * and no code of their own). If they are not signed in yet, the signup form is
 * on the same page and `?next` brings them right back here.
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
  revoked: "លីង invite នេះត្រូវបានបង្កាត់ចោល។ សូមសុំលីងថ្មីពី admin។",
  expired: "លីង invite នេះផុតកំណត់ហើយ។ សូមសុំលីងថ្មីពី admin។",
  exhausted: "លីង invite នេះត្រូវបានប្រើរួចហើយ។ សូមសុំលីងថ្មីពី admin។",
  unknown: "លីង invite នេះមិនត្រឹមត្រូវទេ។",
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

function ConnectInner() {
  const searchParams = useSearchParams();
  const invite = (searchParams?.get("invite") || "").trim();

  const [check, setCheck] = useState<InviteCheck | null>(null);
  const [checking, setChecking] = useState(true);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [username, setUsername] = useState("");

  const [token, setToken] = useState("");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [bot, setBot] = useState<ConnectedBot | null>(null);

  const load = useCallback(async () => {
    if (!invite) {
      setChecking(false);
      return;
    }
    setChecking(true);
    try {
      const [inviteRes, meRes] = await Promise.all([
        fetch("/api/connect/invite?code=" + encodeURIComponent(invite)),
        fetch("/api/auth/me"),
      ]);
      const inviteData = (await inviteRes.json().catch(() => ({}))) as InviteCheck;
      setCheck({
        ok: Boolean(inviteData.ok),
        state: (inviteData.state as InviteState) || "unknown",
        max_uses: inviteData.max_uses,
        expires_at: inviteData.expires_at,
      });
      if (meRes.ok) {
        const me = await meRes.json();
        if (me?.user?.userId) {
          setSignedIn(true);
          setUsername(String(me.user.username || me.user.name || ""));
        } else {
          setSignedIn(false);
        }
      } else {
        setSignedIn(false);
      }
    } catch {
      setCheck({ ok: false, state: "unknown" });
      setSignedIn(false);
    } finally {
      setChecking(false);
    }
  }, [invite]);

  useEffect(() => {
    load();
  }, [load]);

  async function connect(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/connect/bot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invite, token: token.trim(), label }),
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
        <p className="py-20 text-center text-sm text-neutral-500">កំពុងពិនិត្យលីង invite...</p>
      </Shell>
    );
  }

  if (!invite) {
    return (
      <Shell>
        <div className="rounded-2xl border border-neutral-200 bg-white p-8 text-center">
          <ShieldAlert className="mx-auto mb-3 h-8 w-8 text-neutral-400" />
          <h1 className="text-lg font-bold">ត្រូវការលីង invite</h1>
          <p className="mt-2 text-sm text-neutral-600">
            សូមបើកលីងដែល admin ផ្តល់ឱ្យអ្នក (មាន <span className="font-mono">?invite=...</span>)។
          </p>
        </div>
      </Shell>
    );
  }

  if (!check || check.state !== "active") {
    return (
      <Shell>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <ShieldAlert className="mx-auto mb-3 h-8 w-8 text-red-500" />
          <h1 className="text-lg font-bold text-red-900">លីង invite ប្រើមិនបានទេ</h1>
          <p className="mt-2 text-sm text-red-800">
            {STATE_MESSAGES[check?.state || "unknown"]}
          </p>
        </div>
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
