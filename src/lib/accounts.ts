import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Account rules shared by signup, username login, the King panel and the
 * Telegram bridge.
 *
 * Every account has three identities:
 *   - username  : what the owner types to sign in (case-insensitive, unique)
 *   - user_code : the short public ID ("D-0007") shown to the owner and admins
 *   - id        : internal UUID, never shown, used by every foreign key
 * Email is optional contact info only; it is no longer a login credential.
 */

export const USERNAME_RE = /^[a-z0-9._-]{3,32}$/;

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
 * "D-0007" — the human-friendly ID. Generated from the numeric maximum of the
 * existing codes; user_code is UNIQUE so a concurrent insert loses the race and
 * the caller retries with the next number.
 */
export function formatUserCode(n: number): string {
  return `D-${String(n).padStart(4, "0")}`;
}

export function parseUserCode(code: unknown): number {
  const m = /^D-(\d+)$/.exec(String(code || "").toUpperCase());
  return m ? Number(m[1]) : 0;
}

export async function nextUserCode(supabase: SupabaseClient): Promise<string> {
  const { data } = await supabase
    .from("tra_api_users")
    .select("user_code")
    .not("user_code", "is", null)
    .order("user_code", { ascending: false })
    .limit(50);

  let max = 0;
  for (const row of data || []) {
    const n = parseUserCode((row as { user_code?: string }).user_code);
    if (n > max) max = n;
  }
  // +1 for the new account, and never below 1.
  return formatUserCode(max + 1);
}

/** Placeholder display name: an account with no full name falls back to its username. */
export function displayName(name: unknown, username: unknown): string {
  const n = typeof name === "string" ? name.trim() : "";
  if (n) return n;
  return typeof username === "string" ? username : "";
}
