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

// Mirror of src/lib/models.ts (that file is server-side; this keeps the client
// bundle free of server code). Keep the two lists in sync.
export const GEMINI_MODELS = [
  { id: "gemini-3.5-flash-lite", label: "Dopie Fast" },
  { id: "gemini-2.5-pro", label: "Dopie Pro" },
] as const;
