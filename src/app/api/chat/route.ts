import { after, NextRequest, NextResponse } from "next/server";
import {
  createGeminiClient,
  getGeminiApiKeys,
  isRotatableError,
  SYSTEM_INSTRUCTION,
} from "@/lib/gemini";
import { getSupabase } from "@/lib/supabase";
import { hashApiKey, getSessionUser } from "@/lib/security";
import { createLimiter, clientIp } from "@/lib/rateLimit";
import { DEFAULT_MODEL_ID, modelCandidates } from "@/lib/models";
import { resolveTenantBot } from "@/lib/telegramTenant";

export const runtime = "nodejs";
// Allow long streams (up to 10000 output tokens) without the platform cutting them off.
export const maxDuration = 60;

// Output budget per reply: up to 10000 tokens.
const MAX_OUTPUT_TOKENS = 10000;

// Hard payload guard: the browser sends the whole conversation, so this is the
// single ceiling for the request body (messages + inline images).
const MAX_BODY_BYTES = 2 * 1024 * 1024;
// Attachments are only carried on the latest user turn and must stay small.
const MAX_ATTACHMENT_BYTES = 1.5 * 1024 * 1024;

interface IncomingAttachment {
  name: string;
  mimeType: string;
  data: string; // base64 without data: prefix
}

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
  attachments?: IncomingAttachment[];
}

// Only the newest turn may carry images/files. Older turns keep their text, so
// a long conversation can never resend gigabytes of base64 on every request.
function stripStaleAttachments(messages: IncomingMessage[]): IncomingMessage[] {
  const lastUserIdx = messages.reduce(
    (acc, m, i) => (m.role === "user" ? i : acc),
    -1
  );
  return messages.map((m, i) => {
    if (!m.attachments || m.attachments.length === 0) return m;
    if (i !== lastUserIdx) return { ...m, attachments: undefined };
    return m;
  });
}

function estimateBytes(value: unknown): number {
  try {
    return Buffer.byteLength(JSON.stringify(value), "utf8");
  } catch {
    return Number.MAX_SAFE_INTEGER;
  }
}

const chatLimiter = createLimiter(20, 60_000);

type ChatSessionIdentity = {
  ok: true;
  kind: "session";
  userId: string;
  username: string;
  email: string;
  name: string;
};
type ChatKeyIdentity = {
  ok: true;
  kind: "apikey";
  userId: string;
  keyId: string;
  /** Set when the call came from a tenant Telegram bot: usage + history go to this account. */
  tenantOwnerId?: string | null;
  tenantBotId?: string;
};
type ChatIdentity = ChatSessionIdentity | ChatKeyIdentity | { ok: false; response: Response };

/**
 * /api/chat used to be fully public: anyone could burn the Gemini quota.
 * It now requires either a signed-in session cookie or a valid TRA API key
 * (Authorization: Bearer tra_live_...). Disabled accounts and revoked keys are
 * rejected.
 */
async function identify(req: NextRequest): Promise<ChatIdentity> {
  const auth = req.headers.get("authorization") || "";
  const rawKey = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";

  if (rawKey) {
    const supabase = getSupabase();
    const keyHash = hashApiKey(rawKey);
    const { data } = await supabase
      .from("tra_api_keys")
      .select(
        "id, user_id, status, owner:tra_api_users!tra_api_keys_user_id_fkey(is_active)"
      )
      .eq("key_hash", keyHash)
      .single();

    const owner = (data as { owner?: unknown } | null)?.owner;
    const ownerRow = Array.isArray(owner) ? owner[0] : owner;
    const active = (ownerRow as { is_active?: boolean } | undefined)?.is_active !== false;

    if (!data || data.status !== "active" || !active) {
      return {
        ok: false,
        response: Response.json({ error: "Invalid or revoked API key" }, { status: 403 }),
      };
    }
    const tenant = await resolveTenantBot(req);
    return {
      ok: true,
      kind: "apikey",
      userId: data.user_id,
      keyId: data.id,
      tenantOwnerId: tenant?.ownerId || null,
      tenantBotId: tenant?.botId,
    };
  }

  const session = await getSessionUser();
  if (session) {
    return {
      ok: true,
      kind: "session",
      userId: session.userId,
      username: session.username,
      email: session.email,
      name: session.name,
    };
  }

  return {
    ok: false,
    response: Response.json({ error: "Sign in or use an API key to chat." }, { status: 401 }),
  };
}

async function loadMemory(identity: ChatIdentity): Promise<string[]> {
  if (!identity.ok || identity.kind !== "session") return [];
  try {
    const supabase = getSupabase();
    const { data } = await supabase
      .from("dopie_memories")
      .select("fact")
      .in("profile_name", [identity.username, identity.email].filter(Boolean))
      .order("created_at", { ascending: false })
      .limit(12);
    return (data || []).map((r: { fact?: string }) => r.fact || "").filter(Boolean);
  } catch {
    return [];
  }
}

/**
 * A tenant Telegram bot has no browser, so its conversation never reaches
 * /api/sessions. Saving it here is what makes "all the messages go to admin"
 * true: one chat_sessions row per tenant bot, owned by the bot owner, holding
 * the whole conversation the webhook just sent.
 */
async function saveTenantSession(
  identity: ChatIdentity,
  messages: IncomingMessage[]
): Promise<void> {
  if (!identity.ok || identity.kind !== "apikey") return;
  if (!identity.tenantOwnerId || !identity.tenantBotId) return;
  try {
    const supabase = getSupabase();
    const clean = messages.slice(-200).map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: (m.content || "").slice(0, 20000),
      createdAt: Date.now(),
    }));
    const firstUser = clean.find((m) => m.role === "user")?.content || "Telegram bot";
    await supabase.from("chat_sessions").upsert(
      {
        id: "tg-" + identity.tenantBotId,
        title: ("Telegram: " + firstUser).slice(0, 120),
        model: DEFAULT_MODEL_ID,
        messages: clean,
        updated_at: Date.now(),
        user_id: identity.tenantOwnerId,
      },
      { onConflict: "id" }
    );
  } catch {
    // history is a nicety; never break the reply over it
  }
}

async function logChatUsage(identity: ChatIdentity, status: number, start: number): Promise<void> {
  if (!identity.ok || identity.kind !== "apikey") return;
  try {
    const supabase = getSupabase();
    await supabase.from("tra_api_logs").insert({
      key_id: identity.keyId,
      user_id: identity.tenantOwnerId || identity.userId,
      method: "POST",
      endpoint: "/api/chat",
      status_code: status,
      latency_ms: Date.now() - start,
    });
  } catch {
    // logging must never break the reply
  }
}

export async function POST(req: NextRequest) {
  const started = Date.now();
  const identity = await identify(req);
  if (!identity.ok) return identity.response;

  const ip = clientIp(req);
  const limited = chatLimiter(identity.kind === "session" ? identity.userId : ip);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Try again in a minute." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSeconds) } }
    );
  }

  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload too large (max 2MB)." }, { status: 413 });
  }

  try {
    const body = await req.json();
    if (estimateBytes(body) > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Payload too large (max 2MB)." }, { status: 413 });
    }

    const rawMessages: IncomingMessage[] = Array.isArray(body?.messages) ? body.messages : [];
    if (rawMessages.length === 0) {
      return NextResponse.json({ error: "No messages provided." }, { status: 400 });
    }

    const messages = stripStaleAttachments(rawMessages);

    // Validate attachment size up front instead of shipping it to Gemini.
    for (const m of messages) {
      if (!m.attachments) continue;
      for (const att of m.attachments) {
        if (!att?.data || !att?.mimeType) continue;
        const bytes = Math.ceil((att.data.length * 3) / 4);
        if (bytes > MAX_ATTACHMENT_BYTES) {
          return NextResponse.json(
            { error: `Attachment "${att.name || "file"}" is too large (max 1.5MB).` },
            { status: 413 }
          );
        }
      }
    }

    const requestedModel = typeof body?.model === "string" ? body.model : DEFAULT_MODEL_ID;
    const candidates = modelCandidates(requestedModel);

    const apiKeys = getGeminiApiKeys();
    if (apiKeys.length === 0) {
      return NextResponse.json(
        { error: "AI service is not configured. Please set API keys in server environment variables." },
        { status: 500 }
      );
    }

    const memoryFacts = await loadMemory(identity);
    const systemInstruction = memoryFacts.length
      ? `${SYSTEM_INSTRUCTION}\n\nThings the user asked you to remember:\n${memoryFacts.map((f) => `- ${f}`).join("\n")}`
      : SYSTEM_INSTRUCTION;

    const contents = messages.map((m) => {
      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

      if (m.attachments && m.attachments.length > 0) {
        for (const att of m.attachments) {
          if (att.data && att.mimeType) {
            parts.push({ inlineData: { mimeType: att.mimeType, data: att.data } });
          }
        }
      }

      if (m.content) {
        parts.push({ text: m.content });
      } else if (parts.length === 0) {
        parts.push({ text: " " });
      }

      return { role: m.role === "assistant" ? "model" : "user", parts };
    });

    let lastError: unknown = null;

    for (let i = 0; i < apiKeys.length; i++) {
      const key = apiKeys[i];
      const ai = createGeminiClient(key);
      let shouldTryNextKey = false;

      for (const candidateModel of candidates) {
        try {
          const responseStream = await ai.models.generateContentStream({
            model: candidateModel,
            contents,
            config: {
              systemInstruction,
              maxOutputTokens: MAX_OUTPUT_TOKENS,
            },
          });

          const encoder = new TextEncoder();
          const stream = new ReadableStream({
            async start(controller) {
              try {
                for await (const chunk of responseStream) {
                  const rawText = chunk.text;
                  if (rawText) {
                    const cleanText = rawText.replace(/[\u0E00-\u0E7F]+/g, "");
                    if (cleanText) {
                      controller.enqueue(encoder.encode(cleanText));
                    }
                  }
                }
                controller.close();
              } catch (streamErr) {
                controller.error(streamErr);
              }
            },
          });

          void logChatUsage(identity, 200, started);
          if (identity.kind === "apikey" && identity.tenantOwnerId) {
            after(() => saveTenantSession(identity, messages));
          }
          return new Response(stream, {
            status: 200,
            headers: {
              "Content-Type": "text/plain; charset=utf-8",
              "Cache-Control": "no-cache, no-transform",
            },
          });
        } catch (err) {
          lastError = err;
          const errMsg = err instanceof Error ? err.message : String(err);
          const isModelNotFound =
            errMsg.includes("404") ||
            errMsg.includes("NOT_FOUND") ||
            errMsg.includes("no longer available");
          if (isModelNotFound) {
            continue;
          }
          shouldTryNextKey = isRotatableError(err);
          break;
        }
      }

      if (shouldTryNextKey && i < apiKeys.length - 1) {
        continue;
      }
      if (shouldTryNextKey) break;
    }

    const message = lastError instanceof Error ? lastError.message : "All AI service keys failed.";
    void logChatUsage(identity, 502, started);
    return NextResponse.json({ error: message }, { status: 502 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid request.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
