import crypto from "crypto";

/**
 * Public request form ("បំពេញពាក្យសុំ").
 *
 * Anyone can submit a request without an account: the visitor writes what they
 * need and, optionally, leaves a Telegram id or @username. The row lands in the
 * King panel, admin writes an answer there, and the answer is delivered to the
 * visitor by the Telegram bot.
 */

export const REQUEST_KINDS = ["request", "support", "bot", "account", "other"] as const;
export type RequestKind = (typeof REQUEST_KINDS)[number];

export const REQUEST_STATUSES = ["new", "read", "replied", "closed"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const MAX_MESSAGE_LEN = 3000;

export interface RequestRow {
  id: string;
  kind: string;
  topic: string | null;
  name: string | null;
  contact: string | null;
  telegram: string | null;
  message: string;
  status: string;
  reply: string | null;
  replied_at: string | null;
  replied_by: string | null;
  created_at: string;
}

export function normalizeKind(raw: unknown): RequestKind {
  const v = String(raw || "").trim().toLowerCase();
  return (REQUEST_KINDS as readonly string[]).includes(v) ? (v as RequestKind) : "request";
}

export function normalizeStatus(raw: unknown): RequestStatus {
  const v = String(raw || "").trim().toLowerCase();
  return (REQUEST_STATUSES as readonly string[]).includes(v)
    ? (v as RequestStatus)
    : "new";
}

/**
 * Accept the three ways someone can name their Telegram account:
 *   "123456789"      → numeric id, delivered straight to that user
 *   "@sopheaktra"    → username, resolved through the bot's telegram_links
 *   "https://t.me/x" → same as @x
 * Returns a clean string (digits or @username) or "" when it is not usable.
 */
export function normalizeTelegram(raw: unknown): string {
  const text = String(raw || "").trim();
  if (!text) return "";
  const link = text.match(/t\.me\/([A-Za-z0-9_]{3,32})/i);
  if (link) return "@" + link[1];
  if (/^\d{3,20}$/.test(text)) return text;
  const handle = text.replace(/^@/, "");
  if (/^[A-Za-z0-9_]{3,32}$/.test(handle)) return "@" + handle;
  return "";
}

/** The delivery address the bot should use, or "" when there is none. */
export function telegramTarget(value: string | null | undefined): string {
  const clean = normalizeTelegram(value || "");
  return clean;
}

export interface DispatchResult {
  ok: boolean;
  sent: number;
  error?: string;
}

/**
 * Send a request reply through the Telegram bot webhook.
 *
 * The webhook is the only place that owns the bot token, so admin replies go
 * through POST /api/webhook?action=send with the shared WEBHOOK_SECRET. That
 * keeps the app free of Telegram credentials and works for every bot the app
 * serves (the project's own bot and tenant bots alike).
 */
export async function sendTelegramReply(
  baseUrl: string,
  secret: string,
  payload: { telegram: string; text: string; requestId?: string }
): Promise<DispatchResult> {
  const url = baseUrl.replace(/\/+$/, "") + "/api/webhook?action=send";
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Webhook-Secret": secret },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15_000),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      sent?: number;
      error?: string;
    };
    if (!res.ok || !data?.ok) {
      return { ok: false, sent: 0, error: data?.error || "Telegram delivery failed (HTTP " + res.status + ")" };
    }
    return { ok: true, sent: Number(data.sent || 0) };
  } catch (err) {
    return {
      ok: false,
      sent: 0,
      error: err instanceof Error ? err.message : "Telegram delivery failed",
    };
  }
}

/** Shared-secret compare for the webhook <-> app calls. */
export function secretMatches(given: string, expected: string): boolean {
  if (!expected || !given) return false;
  const a = crypto.createHash("sha256").update(given).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}
