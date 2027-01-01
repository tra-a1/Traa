import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/adminGuard";
import { hashPassword } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("tra_api_users")
    .select("id, email, name, role, is_active, created_at")
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const users = data || [];
  const ids = users.map((u) => u.id);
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

  return NextResponse.json({
    users: users.map((u) => ({ ...u, key_count: keyCounts[u.id] || 0 })),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { email, name, password, role = "user" } = await req.json();
    const cleanEmail = typeof email === "string" ? email.toLowerCase().trim() : "";
    const cleanName = typeof name === "string" ? name.trim() : "";
    if (!cleanEmail || !EMAIL_RE.test(cleanEmail) || !cleanName) {
      return NextResponse.json({ error: "Valid email and name are required." }, { status: 400 });
    }
    if (typeof password !== "string" || password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("tra_api_users")
      .insert({
        email: cleanEmail,
        name: cleanName,
        password_hash: hashPassword(password),
        role: role === "admin" ? "admin" : "user",
      })
      .select("id, email, name, role, is_active, created_at")
      .single();

    if (error) {
      const code = (error as { code?: string }).code;
      return NextResponse.json(
        { error: code === "23505" ? "Email already registered." : error.message },
        { status: code === "23505" ? 409 : 500 }
      );
    }
    return NextResponse.json({ user: data });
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
      patch?: { name?: string; role?: string; is_active?: boolean; password?: string };
    };
    if (!id || !patch || typeof patch !== "object") {
      return NextResponse.json({ error: "Missing user id or patch" }, { status: 400 });
    }

    const update: Record<string, unknown> = {};
    if (typeof patch.name === "string" && patch.name.trim()) update.name = patch.name.trim();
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
      .select("id, email, name, role, is_active, created_at")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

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
