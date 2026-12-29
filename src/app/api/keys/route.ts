import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { generateApiKey, getSessionUser } from "@/lib/security";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("tra_api_keys")
    .select("id, name, key_prefix, status, rate_limit_per_min, created_at, last_used_at")
    .eq("user_id", user.userId)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ keys: data || [] });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { name } = await req.json();
  if (!name || typeof name !== "string") {
    return NextResponse.json({ error: "Key name is required." }, { status: 400 });
  }

  const { rawKey, prefix, hash } = generateApiKey();
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("tra_api_keys")
    .insert({
      user_id: user.userId,
      name: name.trim(),
      key_prefix: prefix,
      key_hash: hash,
      status: "active",
    })
    .select("id, name, key_prefix, status, rate_limit_per_min, created_at")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ key: data, rawKey });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, action } = await req.json();
  if (!id || !["revoke", "regenerate"].includes(action)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const supabase = getSupabase();
  if (action === "revoke") {
    const { error } = await supabase
      .from("tra_api_keys")
      .update({ status: "revoked" })
      .eq("id", id)
      .eq("user_id", user.userId);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  const { rawKey, prefix, hash } = generateApiKey();
  const { data, error } = await supabase
    .from("tra_api_keys")
    .update({ key_prefix: prefix, key_hash: hash, status: "active" })
    .eq("id", id)
    .eq("user_id", user.userId)
    .select("id, name, key_prefix, status, rate_limit_per_min, created_at")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ key: data, rawKey });
}
