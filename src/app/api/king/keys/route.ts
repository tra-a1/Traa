import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/adminGuard";
import { generateApiKey } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("tra_api_keys")
    .select(
      "id, name, key_prefix, status, rate_limit_per_min, created_at, last_used_at, user_id, owner:tra_api_users!tra_api_keys_user_id_fkey(email, name)"
    )
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const keys = (data || []).map((row: Record<string, unknown>) => {
    const owner = Array.isArray(row.owner) ? row.owner[0] : row.owner;
    const o = (owner || {}) as { email?: string; name?: string };
    return {
      id: row.id,
      name: row.name,
      key_prefix: row.key_prefix,
      status: row.status,
      rate_limit_per_min: row.rate_limit_per_min,
      created_at: row.created_at,
      last_used_at: row.last_used_at,
      user_id: row.user_id,
      user_email: o.email || null,
      user_name: o.name || null,
    };
  });

  return NextResponse.json({ keys });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const { id, status, rate_limit_per_min, action } = await req.json();
    if (!id) return NextResponse.json({ error: "Missing key id" }, { status: 400 });

    // Regenerate: a brand new secret for the same key row. The old secret stops
    // working immediately because only the hash is stored and it is replaced.
    if (action === "regenerate") {
      const supabase = getSupabase();
      const { rawKey, prefix, hash } = generateApiKey();
      const { data, error } = await supabase
        .from("tra_api_keys")
        .update({ key_prefix: prefix, key_hash: hash, status: "active" })
        .eq("id", id)
        .select("id, name, key_prefix, status, rate_limit_per_min, created_at, user_id")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ key: data, rawKey });
    }

    const update: Record<string, unknown> = {};
    if (status === "active" || status === "revoked") update.status = status;
    if (typeof rate_limit_per_min === "number" && rate_limit_per_min > 0) {
      update.rate_limit_per_min = Math.min(Math.floor(rate_limit_per_min), 10000);
    }
    if (!Object.keys(update).length) {
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("tra_api_keys")
      .update(update)
      .eq("id", id)
      .select("id, status, rate_limit_per_min")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ key: data });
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
  const { error } = await supabase.from("tra_api_keys").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
