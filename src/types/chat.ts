export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  data: string; // base64 without data: prefix
  previewUrl?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  attachments?: Attachment[];
  createdAt: number;
}

export interface ChatSession {
  id: string;
  title: string;
  model: string;
  messages: ChatMessage[];
  updatedAt: number;
}

export const GEMINI_MODELS = [
  { id: "gemini-3.5-flash-lite", label: "TRA Flash (3.5)" },
  { id: "gemini-2.5-pro", label: "TRA Pro (2.5)" },
  { id: "gemini-3.5-flash-lite", label: "TRA Fast (2.0)" },
] as const;
