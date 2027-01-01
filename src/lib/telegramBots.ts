import crypto from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hashApiKey } from "@/lib/security";

/**
 * Telegram tenant bots + invite links.
 *
 * DOPIE runs ONE shared webhook (the Vercel project `tra-telegram-bot`). A
 * customer who wants "a bot like ours" does not get an API key and does not run
 * any code: an admin issues an invite link, the customer opens it, creates a
 * DOPIE account there, and hands over the token they got from @BotFather.
 *
 * The webhook then answers that bot with the shared TRA brain, and everything
 * the customer does (search, watchlist, memories, bot, chat history) stays on
 * their own DOPIE account so it shows up in the King panel like everybody else.
 *
 * Security notes:
 *  - The raw bot token is NEVER stored: `bot_token_enc` is AES-256-GCM with a
 *    key derived from SESSION_SECRET, and `token_hash` is a plain sha256 so we
 *    can detect duplicates / look a bot up without decrypting.
 *  - `handle` is the value that travels in the bot's webhook URL (?id=...). It
 *    is random and reveals nothing about the account or the token.
 */

const HANDLE_BYTES = 24;

export function encryptToken(raw: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is required to store bot tokens");
  const key = crypto.createHash("sha256").update(secret + ":bot-token").digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(raw, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv.toString("base64url"), enc.toString("base64url"), tag.toString("base64url")].join(".");
}

export function decryptToken(blob: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is required to read bot tokens");
  const [ivPart, dataPart, tagPart] = String(blob || "").split(".");
  if (!ivPart || !dataPart || !tagPart) throw new Error("Malformed token blob");
  const key = crypto.createHash("sha256").update(secret + ":bot-token").digest();
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivPart, "base64url"));
  decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(dataPart, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

/** sha256 of the raw token — the same formula the webhook uses to build its per-bot secret. */
export function tokenHash(raw: string): string {
  return hashApiKey(raw);
}

export function newHandle(): string {
  return crypto.randomBytes(HANDLE_BYTES).toString("base64url");
}

/** Telegram bot tokens look like `123456789:AAExxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`. */
export function isValidBotToken(raw: unknown): boolean {
  const token = String(raw || "").trim();
  const split = token.indexOf(":");
  if (split < 1) return false;
  const head = token.slice(0, split);
  const tail = token.slice(split + 1);
  if (!/^\d{5,20}$/.test(head)) return false;
  if (tail.length < 20 || tail.length > 80) return false;
  return /^[A-Za-z0-9_-]+$/.test(tail);
}

export function maskToken(raw: string): string {
  const parts = String(raw || "").split(":");
  if (parts.length < 2 || !parts[1]) return "***";
  return parts[0] + ":****" + parts[1].slice(-4);
}

export interface TelegramBotRow {
  id: string;
  owner_id: string | null;
  handle: string;
  token_hash: string;
  bot_token_enc: string;
  bot_id: string | null;
  bot_username: string | null;
  label: string | null;
  status: string;
  created_at: string;
  last_seen_at: string | null;
}

/** The public shape: never includes the token, encrypted or not. */
export interface PublicBot {
  id: string;
  owner_id: string | null;
  bot_id: string | null;
  bot_username: string | null;
  label: string | null;
  status: string;
  created_at: string;
  last_seen_at: string | null;
}

export function toPublicBot(row: TelegramBotRow): PublicBot {
  return {
    id: row.id,
    owner_id: row.owner_id,
    bot_id: row.bot_id,
    bot_username: row.bot_username,
    label: row.label,
    status: row.status,
    created_at: row.created_at,
    last_seen_at: row.last_seen_at,
  };
}

export interface InviteRow {
  id: string;
  code: string;
  note: string | null;
  created_by: string | null;
  max_uses: number;
  uses: number;
  expires_at: string | null;
  revoked: boolean;
  created_at: string;
  last_used_at: string | null;
  last_used_by: string | null;
}

export type InviteState = "active" | "revoked" | "expired" | "exhausted";

export function inviteState(inv: InviteRow): InviteState {
  if (inv.revoked) return "revoked";
  if (inv.expires_at && new Date(inv.expires_at).getTime() <= Date.now()) return "expired";
  // One bot per link: an invite with any use is done, whatever max_uses says
  // (older rows were created before the limit was fixed at 1).
  if (Number(inv.uses) >= 1) return "exhausted";
  if (Number(inv.uses) >= Number(inv.max_uses || 1)) return "exhausted";
  return "active";
}

/** Invite codes are 6 characters, typed by hand as often as clicked. */
export const INVITE_CODE_LEN = 6;
/** An invite is valid for 24 hours from the moment admin creates it. */
export const INVITE_TTL_HOURS = 24;
/** One invite = one bot. A code dies the moment it is used. */
export const INVITE_MAX_USES = 1;

export function newInviteCode(): string {
  // 6 chars from an unambiguous alphabet (no l, o, 0, 1); typed by a human.
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(INVITE_CODE_LEN);
  let out = "";
  for (let i = 0; i < INVITE_CODE_LEN; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

/** Shape check before hitting the database. */
export function isInviteCode(raw: unknown): boolean {
  return /^[a-z0-9]{6}$/.test(String(raw || "").trim().toLowerCase());
}

export async function findInvite(supabase: SupabaseClient, code: string) {
  const clean = String(code || "").trim().toLowerCase();
  if (!clean) return null;
  const { data } = await supabase.from("bot_invites").select("*").eq("code", clean).maybeSingle();
  return (data as InviteRow | null) || null;
}

/**
 * Consume one use of an invite. The conditional update is the whole check, so
 * two people racing for a 1-use link can never both win.
 */
export async function consumeInvite(
  supabase: SupabaseClient,
  invite: InviteRow,
  userId: string | null
): Promise<boolean> {
  const { data, error } = await supabase
    .from("bot_invites")
    .update({
      uses: Number(invite.uses) + 1,
      last_used_at: new Date().toISOString(),
      last_used_by: userId,
    })
    .eq("id", invite.id)
    .eq("uses", invite.uses)
    .eq("revoked", false)
    .select("id");
  if (error) return false;
  return Array.isArray(data) && data.length === 1;
}
