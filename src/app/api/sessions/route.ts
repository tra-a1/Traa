import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { getSessionUser } from "@/lib/security";

export const runtime = "nodejs";

// The browser keeps sessions in localStorage for instant rendering; this route
// is what makes them durable so the admin dashboard actually has data to read.

interface IncomingMessage {
  id?: string;
  role?: string;
  content?: string;
  createdAt?: number;
}

interface IncomingSession {
  id?: string;
  title?: string;
  model?: string;
  messages?: IncomingMessage[];
  updatedAt?: number;
}

// Strip attachment payloads before persisting (base64 images are megabytes and
// would blow up the JSONB row + the 2MB request limit).
function sanitizeMessages(raw: unknown): IncomingMessage[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-200).map((m) => {
    const msg = (m || {}) as IncomingMessage;
    return {
      id: typeof msg.id === "string" ? msg.id : undefined,
      role: msg.role === "assistant" ? "assistant" : "user",
      content: typeof msg.content === "string" ? msg.content.slice(0, 20000) : "",
      createdAt: typeof msg.createdAt === "number" ? msg.createdAt : Date.now(),
    };
  });
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("chat_sessions")
    .select("id, title, model, messages, updated_at")
    .eq("user_id", user.userId)
    .order("updated_at", { ascending: false })
    .limit(100);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ sessions: data || [] });
}

export async function PUT(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = (await req.json()) as IncomingSession;
    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id) return NextResponse.json({ error: "Missing session id" }, { status: 400 });

    const supabase = getSupabase();

    const { data: existing, error: readError } = await supabase
      .from("chat_sessions")
      .select("id, user_id")
      .eq("id", id)
      .maybeSingle();
    if (readError) return NextResponse.json({ error: readError.message }, { status: 500 });

    // Never let one user overwrite another user's session id.
    if (existing && existing.user_id && existing.user_id !== user.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const row = {
      id,
      title: (typeof body.title === "string" ? body.title : "New Chat").slice(0, 120) || "New Chat",
      model: typeof body.model === "string" ? body.model.slice(0, 80) : "gemini-3.5-flash-lite",
      messages: sanitizeMessages(body.messages),
      updated_at: typeof body.updatedAt === "number" ? Math.round(body.updatedAt) : Date.now(),
      user_id: user.userId,
    };

    const { error } = await supabase.from("chat_sessions").upsert(row, { onConflict: "id" });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid request" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const supabase = getSupabase();
  const { error } = await supabase
    .from("chat_sessions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.userId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
