import { NextRequest, NextResponse } from "next/server";
import { getGeminiApiKeys } from "@/lib/gemini";

let tgKeyIdx = 0;

const TG_API = "https://api.telegram.org/bot";

export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-telegram-bot-api-secret-token");
  if (!process.env.TELEGRAM_WEBHOOK_SECRET || secret !== process.env.TELEGRAM_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const update = await req.json();
    const msg = update?.business_message;
    if (!msg || typeof msg.text !== "string" || !msg.business_connection_id) {
      return NextResponse.json({ ok: true });
    }

    const ownerId = process.env.TELEGRAM_OWNER_ID;
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!ownerId || !botToken) {
      return NextResponse.json({ ok: true });
    }

    // Ignore own messages and messages sent by a business bot
    if (String(msg.from?.id) === String(ownerId) || msg.sender_business_bot) {
      return NextResponse.json({ ok: true });
    }

    // Verify business connection
    const connRes = await fetch(`${TG_API}${botToken}/getBusinessConnection`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ business_connection_id: msg.business_connection_id }),
      signal: AbortSignal.timeout(5000),
    });
    const connData = await connRes.json().catch(() => null);
    const conn = connData?.result;

    if (
      !connData?.ok ||
      !conn?.is_enabled ||
      !conn?.rights?.can_reply ||
      String(conn?.user?.id) !== String(ownerId)
    ) {
      return NextResponse.json({ ok: true });
    }

    // Generate short plain-text reply with Gemini 3.5 Flash-Lite
    const keys = getGeminiApiKeys();
    const apiKey = keys[tgKeyIdx++ % keys.length];
    const geminiRes = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: "You are an AI assistant replying on behalf of the account owner on Telegram. Keep replies short, helpful, and plain text only (no markdown). If asked, clearly state that you are an AI. Never make promises, commitments, or share private information. Never use Thai language or Thai script.",
              },
            ],
          },
          contents: [{ role: "user", parts: [{ text: msg.text }] }],
          generationConfig: { temperature: 0.5, maxOutputTokens: 300 },
        }),
        signal: AbortSignal.timeout(10000),
      }
    );

    const geminiData = await geminiRes.json().catch(() => null);
    let replyText =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
    replyText = replyText.replace(/[\u0E00-\u0E7F]+/g, "").trim();

    if (replyText) {
      await fetch(`${TG_API}${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          business_connection_id: msg.business_connection_id,
          chat_id: msg.chat.id,
          text: replyText,
        }),
        signal: AbortSignal.timeout(5000),
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
