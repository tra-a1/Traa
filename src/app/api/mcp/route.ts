import { NextRequest, NextResponse } from "next/server";
import { authenticateAndLog } from "@/lib/apiAuth";
import { getSupabase } from "@/lib/supabase";
import { getGeminiApiKeys, SYSTEM_INSTRUCTION } from "@/lib/gemini";
import { TRA_MODELS } from "@/lib/models";

const MCP_TOOLS = [
  {
    name: "tra_chat",
    description: "Send messages to TRA AI and receive a response.",
    inputSchema: {
      type: "object",
      properties: {
        message: { type: "string", description: "The message to send to TRA AI" },
      },
      required: ["message"],
    },
  },
  {
    name: "tra_models",
    description: "List available TRA AI models.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "tra_generate",
    description: "Generate AI text from a prompt using TRA AI.",
    inputSchema: {
      type: "object",
      properties: {
        prompt: { type: "string", description: "Prompt for generation" },
      },
      required: ["prompt"],
    },
  },
  {
    name: "tra_usage",
    description: "Check API usage statistics for your TRA API key.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "tra_balance",
    description: "Check available API credits and rate limit quota.",
    inputSchema: { type: "object", properties: {} },
  },
];

let keyStartIndex = 0;

async function callTraAi(prompt: string): Promise<{ text: string; geminiMs: number }> {
  const keys = getGeminiApiKeys();
  if (keys.length === 0) throw new Error("No AI backend keys configured");

  const model = TRA_MODELS[0].id;
  const startIdx = keyStartIndex % keys.length;
  keyStartIndex = (keyStartIndex + 1) % keys.length;
  const geminiStart = Date.now();
  let lastDetail = "";

  for (let offset = 0; offset < keys.length; offset++) {
    const idx = (startIdx + offset) % keys.length;
    const key = keys[idx];
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              maxOutputTokens: 10000,
              thinkingConfig: { thinkingLevel: "minimal" },
            },
          }),
          signal: AbortSignal.timeout(55000),
        }
      );

      const raw = await res.text();
      if (res.ok) {
        let data: unknown = null;
        try {
          data = JSON.parse(raw);
        } catch {
          lastDetail = "Gemini returned a non-JSON body";
          continue;
        }
        const rawText = (data as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        })?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          const text = rawText.replace(/[\u0E00-\u0E7F]+/g, "");
          return { text, geminiMs: Date.now() - geminiStart };
        }
        lastDetail = "Gemini returned an empty candidate";
        continue;
      }

      // Surface what Gemini actually said instead of flattening it to "failed".
      let detail = `HTTP ${res.status}`;
      try {
        const parsed = JSON.parse(raw) as { error?: { message?: string } };
        if (parsed?.error?.message) detail += `: ${parsed.error.message.slice(0, 300)}`;
      } catch {
        if (raw) detail += `: ${raw.slice(0, 300)}`;
      }
      lastDetail = detail;
      console.warn(`[MCP] Gemini key #${idx + 1} failed with ${detail}`);
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === "TimeoutError";
      lastDetail = isTimeout ? "Gemini request timed out" : err instanceof Error ? err.message : "fetch error";
      console.warn(`[MCP] Gemini key #${idx + 1} ${lastDetail}`);
      continue;
    }
  }
  throw new Error(lastDetail || "All AI backend keys failed");
}

export async function POST(req: NextRequest) {
  const auth = await authenticateAndLog(req, "/api/mcp");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const { id = null, method, params } = body || {};

    // JSON-RPC notifications (notifications/initialized, notifications/cancelled, ...)
    // carry no id and must not be answered with a result or an error.
    const isNotification = id === null || id === undefined;
    if (isNotification && typeof method === "string" && method.startsWith("notifications/")) {
      auth.logSuccess(202);
      return new NextResponse(null, { status: 202 });
    }

    if (method === "initialize") {
      await auth.logSuccess(200);
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "TRA Cloud AI MCP", version: "1.0.0" },
        },
      });
    }

    if (method === "tools/list") {
      await auth.logSuccess(200);
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: { tools: MCP_TOOLS },
      });
    }

    if (method === "tools/call") {
      const toolName = params?.name;
      const args = params?.arguments || {};

      if (toolName === "tra_models") {
        await auth.logSuccess(200);
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: JSON.stringify(TRA_MODELS) }] },
        });
      }

      if (toolName === "tra_chat" || toolName === "tra_generate") {
        const input = String(args.message || args.prompt || "").trim();
        if (!input) {
          auth.logSuccess(400);
          return NextResponse.json({
            jsonrpc: "2.0",
            id,
            error: { code: -32602, message: "Missing message or prompt" },
          });
        }
        let reply: string;
        let geminiMs: number;
        try {
          const out = await callTraAi(input);
          reply = out.text;
          geminiMs = out.geminiMs;
        } catch (err) {
          const detail = err instanceof Error ? err.message : "AI backend failed";
          auth.logSuccess(502);
          console.warn(`[MCP] ${toolName} failed: ${detail}`);
          return NextResponse.json({
            jsonrpc: "2.0",
            id,
            error: { code: -32000, message: `AI backend error: ${detail}` },
          });
        }
        auth.logSuccess(200);
        console.log(`[MCP] ${toolName} authMs=${auth.authMs} geminiMs=${geminiMs}`);
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: reply }] },
        });
      }

      if (toolName === "tra_usage") {
        const supabase = getSupabase();
        const { count: total } = await supabase
          .from("tra_api_logs")
          .select("id", { count: "exact", head: true })
          .eq("user_id", auth.apiKey.user_id);

        await auth.logSuccess(200);
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify({ totalRequests: total || 0 }) }],
          },
        });
      }

      if (toolName === "tra_balance") {
        await auth.logSuccess(200);
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  status: auth.apiKey.status,
                  rateLimitPerMin: auth.apiKey.rate_limit_per_min,
                  credits: "Unlimited (Active Tier)",
                }),
              },
            ],
          },
        });
      }

      await auth.logSuccess(404);
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Unknown tool: ${toolName}` },
      });
    }

    await auth.logSuccess(400);
    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  } catch (err) {
    const isJsonError = err instanceof SyntaxError;
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: isJsonError
          ? { code: -32700, message: "Parse error" }
          : { code: -32603, message: err instanceof Error ? err.message : "Internal error" },
      },
      { status: isJsonError ? 400 : 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    name: "TRA Cloud AI MCP",
    protocol: "Model Context Protocol (Streamable HTTP / JSON-RPC 2.0)",
    endpoint: "https://traa.cc.cd/api/mcp",
    auth: "Authorization: Bearer <TRA_API_KEY>",
    tools: MCP_TOOLS.map((t) => t.name),
  });
}
