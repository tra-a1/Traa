import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Account rules shared by signup, username login, the King panel and the
 * Telegram bridge.
 *
 * Every account has three identities:
 *   - username  : what the owner types to sign in (case-insensitive, unique)
 *   - user_code : the 8-character mixed public ID (e.g. "7k3m9x2p") shown to
 *                 the owner and to admins
 *   - id        : internal UUID, never shown, used by every foreign key
 * Email is optional contact info only; it is no longer a login credential.
 */

export const USERNAME_RE = /^[a-z0-9._-]{3,32}$/;

/** Account ID: 8 characters, digits mixed with letters (e.g. "7k3m9x2p"). */
export const USER_CODE_RE = /^[a-z0-9]{8}$/;
export const USER_CODE_LEN = 8;

/**
 * The alphabet for the mixed ID. Lowercase letters (minus the confusable l, o)
 * plus digits: 8 characters gives ~1.0e12 combinations, which is plenty for a
 * public ID and does not leak how many accounts exist.
 *
 * Math.random is deliberate: this is a public label, not a secret, and every
 * code is unique-checked by the database (23505 → retry).
 */
const CODE_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

const CODE_LETTERS = "abcdefghijkmnpqrstuvwxyz";
const CODE_DIGITS = "23456789";

/**
 * 8 characters, digits mixed with letters. Guarantees at least one letter and
 * one digit so every ID really is "mixed" rather than accidentally all-letters.
 */
export function randomUserCode(): string {
  const pick = (alphabet: string) =>
    alphabet[Math.floor(Math.random() * alphabet.length)];

  const chars: string[] = [pick(CODE_LETTERS), pick(CODE_DIGITS)];
  while (chars.length < USER_CODE_LEN) chars.push(pick(CODE_ALPHABET));
  // Shuffle (Fisher-Yates) so the guaranteed letter/digit aren't always first.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

export function isValidUserCode(raw: unknown): boolean {
  return USER_CODE_RE.test(String(raw || "").trim().toLowerCase());
}

export function normalizeUsername(raw: unknown): string {
  return typeof raw === "string" ? raw.trim().toLowerCase() : "";
}

export function isValidUsername(raw: unknown): boolean {
  return USERNAME_RE.test(normalizeUsername(raw));
}

export function normalizeEmail(raw: unknown): string {
  return typeof raw === "string" ? raw.trim().toLowerCase() : "";
}

/**
 * Pick a fresh "8-char mixed" ID that is not used yet.
 *
 * The old design was a counter (D-0001, D-0002, ...), which let anyone who
 * signed up twice learn how many accounts exist. Random codes are independent
 * of account count; uniqueness comes from the DB (user_code is UNIQUE) and the
 * caller retries on 23505, so this is only a cheap pre-check / retry loop.
 */
export async function nextUserCode(supabase: SupabaseClient): Promise<string> {
  for (let attempt = 0; attempt < 12; attempt++) {
    const code = randomUserCode();
    const { data } = await supabase
      .from("tra_api_users")
      .select("id")
      .eq("user_code", code)
      .maybeSingle();
    if (!data) return code;
  }
  // Extremely unlikely; the caller still retries on the unique violation.
  return randomUserCode();
}

/** Placeholder display name: an account with no full name falls back to its username. */
export function displayName(name: unknown, username: unknown): string {
  const n = typeof name === "string" ? name.trim() : "";
  if (n) return n;
  return typeof username === "string" ? username : "";
}
