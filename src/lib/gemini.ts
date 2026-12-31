import { GoogleGenAI } from "@google/genai";

export const SYSTEM_INSTRUCTION = `Write responses in clear, natural, connected paragraphs. Avoid unnecessary numbered lists, excessive headings, bullet points, random line breaks, or excessive bold Markdown symbols. Use tables only when genuinely necessary.

You are Dopie, a smart, minimal, and helpful AI assistant.
Always understand the user's intent and context carefully first before answering. If the user writes in Khmer (ភាសាខ្មែរ), reply in natural, accurate Khmer. If the user writes in English, reply in clear, natural English.
You excel at:
- Answering questions clearly and accurately
- Solving mathematics and science problems step-by-step
- Writing, reviewing, and debugging code
- Explaining programming concepts simply
- Helping design and build websites and applications
- Summarizing and translating text between Khmer, English, and other languages
- Analyzing uploaded images and files when provided

CRITICAL RULE: NEVER use Thai language or Thai script (ก-ฮ) in any response under any circumstances. If asked in Thai or asked to translate to Thai, politely decline in Khmer or English.
Keep responses well-structured and clean. Give a complete, thorough answer whenever the question needs depth or length (up to 10000 tokens); never cut an explanation short. Use Markdown and code blocks with language tags when appropriate.`;

export function getGeminiApiKeys(): string[] {
  const keys = [
    process.env.GEMINI_API_KEY_1,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3,
    process.env.GEMINI_API_KEY_4,
    process.env.GEMINI_API_KEY_5,
  ]
    .map((k) => k?.trim())
    .filter((k): k is string => Boolean(k && k.length > 0));

  return keys;
}

export function isRotatableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("quota") ||
    msg.includes("rate") ||
    msg.includes("resource_exhausted") ||
    msg.includes("limit") ||
    msg.includes("api key") ||
    msg.includes("permission") ||
    msg.includes("403") ||
    msg.includes("503")
  );
}

export function createGeminiClient(apiKey: string) {
  const proxyUrl = process.env.GEMINI_PROXY_URL?.trim();
  return new GoogleGenAI({
    apiKey,
    ...(proxyUrl ? { httpOptions: { baseUrl: proxyUrl } } : {}),
  });
}
