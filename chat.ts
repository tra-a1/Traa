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
  modelUsed?: string;
  createdAt: number;
}

export interface ChatSession {
  id: string;
  title: string;
  model: string;
  messages: ChatMessage[];
  updatedAt: number;
}

export interface DopieSettings {
  personality: "Balanced" | "Concise" | "Detailed & Educational" | "Creative" | string;
  responseLanguage: "Auto (Khmer / English)" | "Khmer" | "English" | string;
  theme: "light" | "dark" | "system";
  accentColor: string;
  fontSize: "small" | "medium" | "large";
  defaultModel: string;
  notifications: boolean;
  voiceEnabled: boolean;
}

export const GEMINI_MODELS = [
  { id: "gemini-2.5-flash", label: "DOPIE Flash 2.5", hint: "លឿន និងឆ្លាតវៃ" },
  { id: "gemini-2.5-pro", label: "DOPIE Pro 2.5", hint: "គិតស៊ីជម្រៅ និងសរសេរកូដ" },
  { id: "gemini-2.0-flash", label: "DOPIE Lite 2.0", hint: "លឿនបំផុត" },
] as const;

export const DEFAULT_SETTINGS: DopieSettings = {
  personality: "Balanced",
  responseLanguage: "Auto (Khmer / English)",
  theme: "light",
  accentColor: "#000000",
  fontSize: "medium",
  defaultModel: GEMINI_MODELS[0].id,
  notifications: true,
  voiceEnabled: true,
};
