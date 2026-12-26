import { GoogleGenAI } from "@google/genai";

export const SYSTEM_INSTRUCTION = `You are TRA AI, a smart, minimal, and helpful AI assistant.
You speak both Khmer (ភាសាខ្មែរ) and English fluently and naturally, matching the user's language.
You excel at:
- Answering questions clearly and accurately
- Solving mathematics and science problems step-by-step
- Writing, reviewing, and debugging code
- Explaining programming concepts simply
- Helping design and build websites and applications
- Summarizing and translating text between Khmer, English, and other languages
- Analyzing uploaded images and files when provided

Keep responses well-structured, clean, and concise. Use Markdown and code blocks with language tags when appropriate.`;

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
  return new GoogleGenAI({ apiKey });
}
