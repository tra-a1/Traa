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
Keep responses well-structured, clean, and concise. Use Markdown and code blocks with language tags when appropriate.`;

export interface InstructionOptions {
  personality?: string;
  responseLanguage?: string;
  profileName?: string;
  memories?: string[];
}

export function buildSystemInstruction(options?: InstructionOptions): string {
  const sections: string[] = [SYSTEM_INSTRUCTION];

  if (options?.profileName && options.profileName.trim() && options.profileName !== "Guest") {
    sections.push(`The user's name is "${options.profileName.trim().slice(0, 60)}". Address them warmly when appropriate.`);
  }

  if (options?.personality) {
    switch (options.personality) {
      case "Concise":
        sections.push("Style preference: Keep answers brief, direct, and to the point.");
        break;
      case "Detailed & Educational":
        sections.push("Style preference: Provide thorough, clear, educational explanations with examples.");
        break;
      case "Creative":
        sections.push("Style preference: Be imaginative, expressive, and engaging while staying helpful.");
        break;
      default:
        break;
    }
  }

  if (options?.responseLanguage === "Khmer") {
    sections.push("Language preference: Always respond in natural, accurate Khmer (ភាសាខ្មែរ), unless quoting code or technical identifiers.");
  } else if (options?.responseLanguage === "English") {
    sections.push("Language preference: Always respond in clear, natural English unless the user explicitly asks for Khmer translation.");
  }

  if (Array.isArray(options?.memories) && options.memories.length > 0) {
    const cleanFacts = options.memories
      .filter((f): f is string => typeof f === "string" && f.trim().length > 0)
      .slice(-15)
      .map((f) => `- ${f.trim().slice(0, 200)}`);
    if (cleanFacts.length > 0) {
      sections.push(`Saved facts about the user:\n${cleanFacts.join("\n")}`);
    }
  }

  return sections.join("\n\n");
}

export function getGeminiApiKeys(): string[] {
  const rawKeys = [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_1,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3,
    process.env.GEMINI_API_KEY_4,
    process.env.GEMINI_API_KEY_5,
  ]
    .map((k) => k?.trim())
    .filter((k): k is string => Boolean(k && k.length > 0));

  return Array.from(new Set(rawKeys));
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
    msg.includes("api_key") ||
    msg.includes("permission") ||
    msg.includes("403") ||
    msg.includes("503") ||
    msg.includes("overloaded")
  );
}

export function createGeminiClient(apiKey: string) {
  const proxyUrl = process.env.GEMINI_PROXY_URL?.trim();
  return new GoogleGenAI({
    apiKey,
    ...(proxyUrl ? { httpOptions: { baseUrl: proxyUrl } } : {}),
  });
}
