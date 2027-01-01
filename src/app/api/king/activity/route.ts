import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/adminGuard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ActivityKind = "chat" | "memory" | "key" | "telegram" | "word" | "api" | "session" | "user" | "bot";

interface ActivityItem {
  id: string;
  kind: ActivityKind;
  title: string;
  detail: string;
  who: string;
  at: string;
}

const LIMIT_PER_SOURCE = 40;
const MAX_ITEMS = 200;

function ownerOf(row: Record<string, unknown>): { username?: string; email?: string; name?: string } {
  const raw = Array.isArray(row.owner) ? row.owner[0] : row.owner;
  const o = (raw || {}) as { username?: string; email?: string; name?: string };
  return o || {};
}

/** A person label: prefer the DOPIE username, fall back to email or name. */
function who(username?: string | null, email?: string | null, name?: string | null): string {
  if (username) return "@" + username;
  if (email) return email;
  if (name) return name;
  return "—";
}

/**
 * One timeline: every user activity the admin might want to see, regardless of
 * which table it lives in. Each source keeps its own panel tab; this endpoint
 * merges recent rows into a single newest-first feed so nothing is missed.
 */
export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const kindFilter = (searchParams.get("kind") || "").trim().toLowerCase();
  const limit = Math.min(
    Math.max(Number.parseInt(searchParams.get("limit") || "120", 10) || 120, 10),
    MAX_ITEMS
  );

  const supabase = getSupabase();

  const [logs, memories, keys, telegram, words, sessions, users, bots] = await Promise.all([
    supabase
      .from("tra_api_logs")
      .select(
        "id, method, endpoint, status_code, latency_ms, created_at, owner:tra_api_users!tra_api_logs_user_id_fkey(username, email, name)"
      )
      .order("created_at", { ascending: false })
      .limit(LIMIT_PER_SOURCE),
    supabase
      .from("dopie_memories")
      .select("id, profile_name, fact, created_at")
      .order("created_at", { ascending: false })
      .limit(LIMIT_PER_SOURCE),
    supabase
      .from("tra_api_keys")
      .select(
        "id, name, key_prefix, status, created_at, last_used_at, owner:tra_api_users!tra_api_keys_user_id_fkey(username, email, name)"
      )
      .order("created_at", { ascending: false })
      .limit(LIMIT_PER_SOURCE),
    supabase
      .from("telegram_links")
      .select("telegram_id, telegram_username, telegram_name, dopie_username, last_seen_at")
      .order("last_seen_at", { ascending: false })
      .limit(LIMIT_PER_SOURCE),
    supabase
      .from("khmer_words")
      .select("id, word, created_at")
      .order("created_at", { ascending: false })
      .limit(LIMIT_PER_SOURCE),
    supabase
      .from("chat_sessions")
      .select(
        "id, title, model, messages, updated_at, owner:tra_api_users!chat_sessions_user_id_fkey(username, email, name)"
      )
      .order("updated_at", { ascending: false })
      .limit(LIMIT_PER_SOURCE),
    supabase
      .from("tra_api_users")
      .select("id, username, user_code, email, name, role, is_active, created_at")
      .order("created_at", { ascending: false })
      .limit(LIMIT_PER_SOURCE),
    supabase
      .from("telegram_bots")
      .select(
        "id, handle, bot_username, label, status, created_at, last_seen_at, owner:tra_api_users!telegram_bots_owner_id_fkey(username, user_code, email, name)"
      )
      .order("created_at", { ascending: false })
      .limit(LIMIT_PER_SOURCE),
  ]);

  const items: ActivityItem[] = [];

  for (const row of (logs.data || []) as Record<string, unknown>[]) {
    const o = ownerOf(row);
    const status = Number(row.status_code || 0);
    items.push({
      id: "api:" + row.id,
      kind: "api",
      title: String(row.method || "GET") + " " + String(row.endpoint || ""),
      detail: status + " · " + String(row.latency_ms ?? 0) + "ms",
      who: who(o.username, o.email, o.name),
      at: String(row.created_at || ""),
    });
  }

  for (const row of (memories.data || []) as Record<string, unknown>[]) {
    items.push({
      id: "memory:" + row.id,
      kind: "memory",
      title: "ចងចាំអំពី " + String(row.profile_name || "—"),
      detail: String(row.fact || ""),
      who: "@" + String(row.profile_name || ""),
      at: String(row.created_at || ""),
    });
  }

  for (const row of (keys.data || []) as Record<string, unknown>[]) {
    const o = ownerOf(row);
    const used = row.last_used_at ? "ប្រើចុងក្រោយ " + String(row.last_used_at) : "មិនទាន់ប្រើ";
    items.push({
      id: "key:" + row.id,
      kind: "key",
      title: "API key " + String(row.name || row.key_prefix || ""),
      detail: String(row.status || "") + " · " + (row.key_prefix ? String(row.key_prefix) + "…" : "") + " · " + used,
      who: who(o.username, o.email, o.name),
      at: String(row.created_at || ""),
    });
  }

  for (const row of (telegram.data || []) as Record<string, unknown>[]) {
    const label = row.telegram_username ? "@" + String(row.telegram_username) : "Telegram " + String(row.telegram_id);
    items.push({
      id: "tg:" + String(row.telegram_id),
      kind: "telegram",
      title: label,
      detail:
        "Telegram ID " +
        String(row.telegram_id) +
        (row.dopie_username ? " → @" + String(row.dopie_username) : " (មិនទាន់ភ្ជាប់គណនី)") +
        (row.telegram_name ? " · " + String(row.telegram_name) : ""),
      who: row.dopie_username ? "@" + String(row.dopie_username) : "—",
      at: String(row.last_seen_at || ""),
    });
  }

  for (const row of (words.data || []) as Record<string, unknown>[]) {
    items.push({
      id: "word:" + row.id,
      kind: "word",
      title: "ពាក្យខ្មែរ",
      detail: String(row.word || ""),
      who: "—",
      at: String(row.created_at || ""),
    });
  }

  for (const row of (sessions.data || []) as Record<string, unknown>[]) {
    const o = ownerOf(row);
    const msgs = Array.isArray(row.messages) ? row.messages.length : 0;
    items.push({
      id: "session:" + row.id,
      kind: "session",
      title: String(row.title || "Chat session"),
      detail: String(row.model || "") + " · " + msgs + " សារ",
      who: who(o.username, o.email, o.name),
      at: String(row.updated_at || ""),
    });
  }

  for (const row of (users.data || []) as Record<string, unknown>[]) {
    items.push({
      id: "user:" + row.id,
      kind: "user",
      title: "គណនីថ្មី @" + String(row.username || row.email || row.id),
      detail:
        "ID " +
        String(row.user_code || "—") +
        " · " +
        String(row.role || "user") +
        (row.is_active === false ? " · បានបិទ" : ""),
      who: who(row.username as string, row.email as string | null, row.name as string | null),
      at: String(row.created_at || ""),
    });
  }

  for (const row of (bots.data || []) as Record<string, unknown>[]) {
    const o = ownerOf(row);
    items.push({
      id: "bot:" + String(row.id),
      kind: "bot",
      title: "Telegram bot " + (row.bot_username ? "@" + String(row.bot_username) : String(row.label || row.handle || "")),
      detail:
        "ម្ចាស់ " + who(o.username, o.email, o.name) +
        " · " + String(row.status || "active"),
      who: who(o.username, o.email, o.name),
      at: String(row.last_seen_at || row.created_at || ""),
    });
  }

  const filtered = kindFilter ? items.filter((i) => i.kind === kindFilter) : items;
  filtered.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));

  const counts: Record<string, number> = {};
  for (const it of items) counts[it.kind] = (counts[it.kind] || 0) + 1;

  return NextResponse.json({
    items: filtered.slice(0, limit),
    total: filtered.length,
    counts,
    kinds: ["user", "api", "chat", "memory", "key", "telegram", "session", "word", "bot"],
  });
}
