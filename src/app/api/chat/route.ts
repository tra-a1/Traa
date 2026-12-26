import { NextRequest } from "next/server";
import {
  createGeminiClient,
  getGeminiApiKeys,
  isRotatableError,
  SYSTEM_INSTRUCTION,
} from "@/lib/gemini";

export const runtime = "nodejs";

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
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.0-flash",
]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const messages: IncomingMessage[] = Array.isArray(body?.messages) ? body.messages : [];
    const requestedModel = typeof body?.model === "string" ? body.model : "gemini-2.5-flash";
    const model = ALLOWED_MODELS.has(requestedModel) ? requestedModel : "gemini-2.5-flash";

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
            "No Gemini API keys configured. Please set GEMINI_API_KEY_1..5 in environment variables.",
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

    for (let i = 0; i < apiKeys.length; i++) {
      const key = apiKeys[i];
      try {
        const ai = createGeminiClient(key);
        const responseStream = await ai.models.generateContentStream({
          model,
          contents,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
          },
        });

        const encoder = new TextEncoder();
        const stream = new ReadableStream({
          async start(controller) {
            try {
              for await (const chunk of responseStream) {
                const text = chunk.text;
                if (text) {
                  controller.enqueue(encoder.encode(text));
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
        if (isRotatableError(err) && i < apiKeys.length - 1) {
          continue;
        }
        if (i < apiKeys.length - 1) {
          continue;
        }
      }
    }

    const message =
      lastError instanceof Error ? lastError.message : "All Gemini API keys failed.";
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
