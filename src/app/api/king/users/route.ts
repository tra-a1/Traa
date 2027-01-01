import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/adminGuard";
import { hashPassword } from "@/lib/security";
import {
  formatUserCode,
  isValidUsername,
  normalizeEmail,
  normalizeUsername,
  parseUserCode,
} from "@/lib/accounts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("tra_api_users")
    .select("id, username, user_code, email, name, role, is_active, created_at")
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const users = data || [];
  const ids = users.map((u) => u.id);
  const usernames = users
    .map((u) => (u as { username?: string }).username)
    .filter((u): u is string => Boolean(u));

  const keyCounts: Record<string, number> = {};
  if (ids.length) {
    const { data: keys } = await supabase
      .from("tra_api_keys")
      .select("user_id")
      .in("user_id", ids);
    for (const k of keys || []) {
      keyCounts[k.user_id] = (keyCounts[k.user_id] || 0) + 1;
    }
  }

  // Telegram identities linked to each account, so admin sees both sides.
  const linksByUsername: Record<string, { telegram_id: string; telegram_username: string | null; last_seen_at: string }[]> = {};
  if (usernames.length) {
    const { data: links } = await supabase
      .from("telegram_links")
      .select("telegram_id, telegram_username, dopie_username, last_seen_at")
      .in("dopie_username", usernames)
      .order("last_seen_at", { ascending: false });
    for (const l of (links || []) as { telegram_id: string; telegram_username: string | null; dopie_username: string; last_seen_at: string }[]) {
      (linksByUsername[l.dopie_username] ||= []).push({
        telegram_id: l.telegram_id,
        telegram_username: l.telegram_username,
        last_seen_at: l.last_seen_at,
      });
    }
  }

  return NextResponse.json({
    users: users.map((u) => {
      const username = (u as { username?: string }).username || "";
      return {
        ...u,
        key_count: keyCounts[u.id] || 0,
        telegram_links: linksByUsername[username] || [],
      };
    }),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const username = normalizeUsername(body.username);
    const email = normalizeEmail(body.email);
    const cleanName = typeof body.name === "string" ? body.name.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const role = body.role === "admin" ? "admin" : "user";

    if (!isValidUsername(username)) {
      return NextResponse.json(
        { error: "Username must be 3-32 characters: a-z, 0-9, dot, dash or underscore." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }
    if (email && !EMAIL_RE.test(email)) {
      return NextResponse.json({ error: "Email address looks invalid." }, { status: 400 });
    }

    const supabase = getSupabase();
    const { data: taken } = await supabase
      .from("tra_api_users")
      .select("id")
      .eq("username", username)
      .maybeSingle();
    if (taken) {
      return NextResponse.json({ error: "Username is already taken." }, { status: 409 });
    }

    // Next code from the current maximum, retried on the unique race.
    const { data: codes } = await supabase
      .from("tra_api_users")
      .select("user_code")
      .not("user_code", "is", null)
      .limit(1000);
    let max = 0;
    for (const c of codes || []) {
      const n = parseUserCode((c as { user_code?: string }).user_code);
      if (n > max) max = n;
    }

    let created = null as Record<string, unknown> | null;
    let lastMsg = "";
    for (let attempt = 0; attempt < 3 && !created; attempt++) {
      const { data, error } = await supabase
        .from("tra_api_users")
        .insert({
          username,
          user_code: formatUserCode(max + 1 + attempt),
          email: email || null,
          name: cleanName || username,
          password_hash: hashPassword(password),
          role,
        })
        .select("id, username, user_code, email, name, role, is_active, created_at")
        .single();
      if (data) {
        created = data as Record<string, unknown>;
        break;
      }
      lastMsg = error?.message || "insert failed";
      const code = (error as { code?: string }).code;
      if (code === "23505" && lastMsg.includes("username")) {
        return NextResponse.json({ error: "Username is already taken." }, { status: 409 });
      }
      if (code !== "23505") {
        return NextResponse.json({ error: lastMsg }, { status: 500 });
      }
    }
    if (!created) {
      return NextResponse.json({ error: "Could not allocate an account ID." }, { status: 500 });
    }
    return NextResponse.json({ user: created });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id, patch } = (await req.json()) as {
      id?: string;
      patch?: {
        name?: string;
        role?: string;
        is_active?: boolean;
        password?: string;
        username?: string;
        email?: string;
      };
    };
    if (!id || !patch || typeof patch !== "object") {
      return NextResponse.json({ error: "Missing user id or patch" }, { status: 400 });
    }

    const update: Record<string, unknown> = {};
    if (typeof patch.name === "string" && patch.name.trim()) update.name = patch.name.trim();
    if (patch.username !== undefined) {
      if (!isValidUsername(patch.username)) {
        return NextResponse.json(
          { error: "Username must be 3-32 characters: a-z, 0-9, dot, dash or underscore." },
          { status: 400 }
        );
      }
      update.username = normalizeUsername(patch.username);
    }
    if (patch.email !== undefined) update.email = normalizeEmail(patch.email) || null;
    if (patch.role === "admin" || patch.role === "user") update.role = patch.role;
    if (typeof patch.is_active === "boolean") update.is_active = patch.is_active;
    if (typeof patch.password === "string") {
      if (patch.password.length < 6) {
        return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
      }
      update.password_hash = hashPassword(patch.password);
    }

    if (!Object.keys(update).length) {
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
    }

    const supabase = getSupabase();

    // Last-admin guard: never leave the panel with zero active admins.
    if (update.role === "user" || update.is_active === false) {
      const { data: target } = await supabase
        .from("tra_api_users")
        .select("role")
        .eq("id", id)
        .maybeSingle();
      if (target?.role === "admin") {
        const { count } = await supabase
          .from("tra_api_users")
          .select("id", { count: "exact", head: true })
          .eq("role", "admin")
          .eq("is_active", true)
          .neq("id", id);
        if (!count) {
          return NextResponse.json(
            { error: "Cannot demote or disable the last active admin." },
            { status: 400 }
          );
        }
      }
    }

    const { data, error } = await supabase
      .from("tra_api_users")
      .update(update)
      .eq("id", id)
      .select("id, username, user_code, email, name, role, is_active, created_at")
      .single();
    if (error) {
      const code = (error as { code?: string }).code;
      return NextResponse.json(
        { error: code === "23505" ? "Username is already taken." : error.message },
        { status: code === "23505" ? 409 : 500 }
      );
    }

    return NextResponse.json({ user: data });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const supabase = getSupabase();
  const { data: target } = await supabase
    .from("tra_api_users")
    .select("role")
    .eq("id", id)
    .maybeSingle();
  if (target?.role === "admin") {
    const { count } = await supabase
      .from("tra_api_users")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin")
      .eq("is_active", true)
      .neq("id", id);
    if (!count) {
      return NextResponse.json({ error: "Cannot delete the last active admin." }, { status: 400 });
    }
  }

  const { error } = await supabase.from("tra_api_users").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
