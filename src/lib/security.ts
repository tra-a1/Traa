import crypto from "crypto";
import { cookies } from "next/headers";
import { getSupabase } from "@/lib/supabase";

const SESSION_COOKIE = "tra_studio_session";

function getSecret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET is required in production");
  return "tra-dev-only-secret";
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(derived, "hex"));
}

export function generateApiKey(): { rawKey: string; prefix: string; hash: string } {
  const randomPart = crypto.randomBytes(24).toString("hex");
  const rawKey = `tra_live_${randomPart}`;
  const prefix = `${rawKey.slice(0, 14)}...${rawKey.slice(-4)}`;
  const hash = hashApiKey(rawKey);
  return { rawKey, prefix, hash };
}

export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey).digest("hex");
}

export interface SessionPayload {
  userId: string;
  /** Login identity — what the owner typed to sign in. */
  username: string;
  /** Optional contact email; no longer a login credential. */
  email: string;
  name: string;
  role: string;
  exp: number;
}

export function signSession(payload: Omit<SessionPayload, "exp">): string {
  const full: SessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const data = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as SessionPayload;
    if (parsed.exp < Date.now()) return null;
    // Cookies issued before usernames existed have no username field; fall back
    // to the email local part so old sessions stay valid instead of bouncing.
    if (!parsed.username) {
      parsed.username = parsed.email ? parsed.email.split("@")[0] : "";
    }
    if (!parsed.email) parsed.email = "";
    return parsed;
  } catch {
    return null;
  }
}

/**
 * A signed cookie proves who you were at login time, not that the account is
 * still enabled. Admins disable accounts with `is_active = false`, so every
 * session-authenticated route re-checks that flag before trusting the token.
 *
 * The password-only admin session (userId "admin") has no row in tra_api_users
 * and is intentionally exempt.
 */
export async function getSessionUser(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = verifySessionToken(token);
  if (!session) return null;

  const isPasswordAdminSession = session.userId === "admin" && session.role === "admin";
  if (!isPasswordAdminSession) {
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from("tra_api_users")
        .select("is_active")
        .eq("id", session.userId)
        .maybeSingle();
      if (error || !data || data.is_active === false) return null;
    } catch {
      return null;
    }
  }

  return session;
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE;
