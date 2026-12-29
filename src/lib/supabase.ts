import { createClient } from "@supabase/supabase-js";
import type { ChatSession } from "@/types/chat";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  "https://zxurswpcaidcxkajxuwu.supabase.co";

const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  "sb_publishable_ooUETYraUVoP3lG74kKC6w_ZLammEgs";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function syncSessionToSupabase(session: ChatSession): Promise<void> {
  try {
    await supabase.from("chat_sessions").upsert({
      id: session.id,
      title: session.title,
      model: session.model,
      messages: session.messages,
      updated_at: session.updatedAt,
    });
  } catch {
    // Non-blocking sync
  }
}

export async function deleteSessionFromSupabase(id: string): Promise<void> {
  try {
    await supabase.from("chat_sessions").delete().eq("id", id);
  } catch {
    // Non-blocking sync
  }
}

export function getSupabase() {
  const url = process.env.SUPABASE_URL || "";
  const key = process.env.SUPABASE_ANON_KEY || "";
  return createClient(url, key);
}
