import { NextRequest } from "next/server";
import {
  createGeminiClient,
  getGeminiApiKeys,
  isRotatableError,
  SYSTEM_INSTRUCTION,
} from "@/lib/gemini";

export const runtime = "nodejs";
// Allow long streams (up to 10000 output tokens) without the platform cutting them off.
export const maxDuration = 60;

// Output budget per reply: up to 10000 tokens.
const MAX_OUTPUT_TOKENS = 10000;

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

const ALLOWED_MODELS = new Set([
  "gemini-3.5-flash-lite",
  "gemini-2.5-pro",
  "gemini-3.5-flash-lite",
]);

const chatRateMap = new Map<string, { count: number; resetAt: number }>();

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const entry = chatRateMap.get(ip);
  if (entry && now < entry.resetAt) {
    if (entry.count >= 20) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded. Try again in a minute." }), { status: 429 });
    }
    entry.count++;
  } else {
    chatRateMap.set(ip, { count: 1, resetAt: now + 60_000 });
  }
  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > 2 * 1024 * 1024) {
    return new Response(JSON.stringify({ error: "Payload too large (max 2MB)." }), { status: 413 });
  }
  try {
    const body = await req.json();
    const messages: IncomingMessage[] = Array.isArray(body?.messages) ? body.messages : [];
    const requestedModel = typeof body?.model === "string" ? body.model : "gemini-3.5-flash-lite";
    const model = ALLOWED_MODELS.has(requestedModel) ? requestedModel : "gemini-3.5-flash-lite";

    if (messages.length === 0) {
      return new Response(JSON.stringify({ error: "No messages provided." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const apiKeys = getGeminiApiKeys();
    if (apiKeys.length === 0) {
      return new Response(
        JSON.stringify({
          error:
            "AI service is not configured. Please set API keys in server environment variables.",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const contents = messages.map((m) => {
      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (m.attachments && m.attachments.length > 0) {
        for (const att of m.attachments) {
          if (att.data && att.mimeType) {
            parts.push({
              inlineData: {
                mimeType: att.mimeType,
                data: att.data,
              },
            });
          }
        }
      }

      if (m.content) {
        parts.push({ text: m.content });
      } else if (parts.length === 0) {
        parts.push({ text: " " });
      }

      return {
        role: m.role === "assistant" ? "model" : "user",
        parts,
      };
    });

    let lastError: unknown = null;

    const fallbackModels = Array.from(
      new Set([
        model,
        "gemini-3.5-flash-lite",
        "gemini-3.5-flash-lite",
        "gemini-3.5-flash-lite",
        "gemini-3.5-flash-lite",
      ])
    );

    for (let i = 0; i < apiKeys.length; i++) {
      const key = apiKeys[i];
      const ai = createGeminiClient(key);
      let shouldTryNextKey = false;

      for (const candidateModel of fallbackModels) {
        try {
          const responseStream = await ai.models.generateContentStream({
            model: candidateModel,
            contents,
            config: {
              systemInstruction: SYSTEM_INSTRUCTION,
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
          if (isRotatableError(err)) {
            shouldTryNextKey = true;
            break;
          }
          shouldTryNextKey = true;
          break;
        }
      }

      if (shouldTryNextKey && i < apiKeys.length - 1) {
        continue;
      }
    }

    const message =
      lastError instanceof Error ? lastError.message : "All AI service keys failed.";
    return new Response(JSON.stringify({ error: message }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid request.";
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
}
