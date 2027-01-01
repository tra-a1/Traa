import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { createLimiter, clientIp } from "@/lib/rateLimit";
import { MAX_MESSAGE_LEN, normalizeKind, normalizeTelegram } from "@/lib/requests";
import { getSessionUser } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const requestLimiter = createLimiter(6, 10 * 60_000);

/**
 * Public request form: POST /api/request
 *
 * No account needed. The submission is stored for the King panel, where admin
 * writes an answer; if the visitor left a Telegram id or @username the answer
 * is delivered to them by the Telegram bot.
 */
export async function POST(req: NextRequest) {
  const limit = requestLimiter(clientIp(req));
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: "Too many requests. Try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;

    const message = String(body.message || "").trim();
    if (message.length < 3) {
      return NextResponse.json({ ok: false, error: "Please write your request." }, { status: 400 });
    }
    if (message.length > MAX_MESSAGE_LEN) {
      return NextResponse.json(
        { ok: false, error: `Message is too long (max ${MAX_MESSAGE_LEN} characters).` },
        { status: 400 }
      );
    }

    const rawTelegram = String(body.telegram || "").trim();
    const telegram = normalizeTelegram(rawTelegram);
    if (rawTelegram && !telegram) {
      return NextResponse.json(
        { ok: false, error: "Telegram must be a numeric id or @username." },
        { status: 400 }
      );
    }

    const session = await getSessionUser().catch(() => null);

    const supabase = getSupabase();
    const row = {
      kind: normalizeKind(body.kind),
      topic: String(body.topic || "").trim().slice(0, 120) || null,
      name: String(body.name || "").trim().slice(0, 80) || session?.username || null,
      contact: String(body.contact || "").trim().slice(0, 120) || null,
      telegram: telegram || null,
      message,
      status: "new",
    };

    const { data, error } = await supabase
      .from("bot_requests")
      .insert(row)
      .select("id, created_at")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { ok: false, error: error?.message || "Could not save your request." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      id: (data as { id: string }).id,
      telegram: telegram || null,
      message: telegram
        ? "បានទទួលពាក្យសុំហើយ។ Admin នឹងឆ្លើយតបមកអ្នកតាម Telegram។"
        : "បានទទួលពាក្យសុំហើយ។ សូមដាក់ Telegram ដើម្បីទទួលការឆ្លើយតប។",
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
}
