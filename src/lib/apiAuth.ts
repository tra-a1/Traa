import { after, NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { hashApiKey } from "@/lib/security";
import { resolveTenantBot } from "@/lib/telegramTenant";

interface CachedKey {
  id: string;
  user_id: string;
  status: string;
  rate_limit_per_min: number;
  is_active: boolean;
  expiresAt: number;
}

const KEY_CACHE_TTL_MS = 30_000;
const keyCache = new Map<string, CachedKey>();
const rateWindow = new Map<string, { count: number; windowStart: number }>();

/**
 * A tenant Telegram bot calls the API with DOPIE's shared key plus
 * `X-Tra-Bot: <handle>`. The key pays for the call (rate limits, latency log)
 * but the usage is filed under the bot's owner, so admin sees the customer's
 * bot activity on the customer's account instead of on admin's own.
 */
async function tenantOwnerId(req: NextRequest): Promise<string | null> {
  const tenant = await resolveTenantBot(req);
  return tenant?.ownerId || null;
}

export async function authenticateAndLog(req: NextRequest, endpoint: string) {
  const start = Date.now();
  const auth = req.headers.get("authorization") || "";
  const rawKey = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";

  if (!rawKey) {
    return { error: NextResponse.json({ error: "Missing Bearer API key" }, { status: 401 }) };
  }

  const supabase = getSupabase();
  const keyHash = hashApiKey(rawKey);
  const now = Date.now();

  let apiKey = keyCache.get(keyHash);
  let keyLookupMs = 0;

  if (!apiKey || apiKey.expiresAt <= now) {
    const keyStart = Date.now();
    // tra_api_keys is owned by tra_api_users; the account's is_active flag must
    // also gate the key (disabled account => key stops working immediately).
    const { data } = await supabase
      .from("tra_api_keys")
      .select(
        "id, user_id, status, rate_limit_per_min, owner:tra_api_users!tra_api_keys_user_id_fkey(is_active)"
      )
      .eq("key_hash", keyHash)
      .single();
    keyLookupMs = Date.now() - keyStart;

    const owner = (data as { owner?: { is_active?: boolean } | { is_active?: boolean }[] } | null)?.owner;
    const ownerRow = Array.isArray(owner) ? owner[0] : owner;
    const ownerActive = ownerRow?.is_active !== false;

    if (!data || data.status !== "active" || !ownerActive) {
      keyCache.delete(keyHash);
      console.log(`[apiAuth] ${endpoint} keyLookupMs=${keyLookupMs} status=403`);
      return { error: NextResponse.json({ error: "Invalid or revoked API key" }, { status: 403 }) };
    }

    apiKey = { ...data, is_active: ownerActive, expiresAt: now + KEY_CACHE_TTL_MS };
    keyCache.set(keyHash, apiKey);
  }

  // Fast in-memory 60s rate limit window (synced with DB on cold start)
  let rateLimitMs = 0;
  let entry = rateWindow.get(apiKey.id);
  if (!entry || now - entry.windowStart >= 60_000) {
    const rlStart = Date.now();
    const oneMinAgo = new Date(now - 60_000).toISOString();
    const { count } = await supabase
      .from("tra_api_logs")
      .select("id", { count: "exact", head: true })
      .eq("key_id", apiKey.id)
      .gte("created_at", oneMinAgo);
    rateLimitMs = Date.now() - rlStart;
    entry = { count: count || 0, windowStart: now };
    rateWindow.set(apiKey.id, entry);
  }

  if (entry.count >= apiKey.rate_limit_per_min) {
    console.log(`[apiAuth] ${endpoint} keyLookupMs=${keyLookupMs} rateLimitMs=${rateLimitMs} status=429`);
    after(async () => {
      await supabase.from("tra_api_logs").insert({
        key_id: apiKey.id,
        user_id: apiKey.user_id,
        method: req.method,
        endpoint,
        status_code: 429,
        latency_ms: Date.now() - start,
      });
    });
    return { error: NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 }) };
  }

  entry.count += 1;

  after(async () => {
    await supabase
      .from("tra_api_keys")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", apiKey.id);
  });

  const authMs = Date.now() - start;
  console.log(`[apiAuth] ${endpoint} keyLookupMs=${keyLookupMs} rateLimitMs=${rateLimitMs} authMs=${authMs}`);

  const tenantOwner = await tenantOwnerId(req);
  const billedUserId = tenantOwner || apiKey.user_id;

  return {
    apiKey,
    authMs,
    tenantOwnerId: tenantOwner,
    logSuccess: (statusCode: number) => {
      const logStart = Date.now();
      after(async () => {
        await supabase.from("tra_api_logs").insert({
          key_id: apiKey!.id,
          user_id: billedUserId,
          method: req.method,
          endpoint,
          status_code: statusCode,
          latency_ms: Date.now() - start,
        });
        console.log(`[apiAuth] ${endpoint} status=${statusCode} logMs=${Date.now() - logStart}`);
      });
    },
  };
}
