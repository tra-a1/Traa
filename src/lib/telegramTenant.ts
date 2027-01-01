import { getSupabase } from "@/lib/supabase";
import type { TelegramBotRow } from "@/lib/telegramBots";

/**
 * Who is calling? Tenant Telegram bots have no API key of their own: the
 * webhook calls /api/chat and /api/mcp with DOPIE's shared key and adds
 * `X-Tra-Bot: <handle>`. Everything such a call produces (API logs, chat
 * sessions) is filed under the bot owner's account, so the customer sees the
 * same history in DOPIE and admin sees it in the King panel like any other
 * account.
 */
export interface TenantContext {
  botId: string;
  ownerId: string | null;
  botUsername: string | null;
  botLabel: string | null;
  handle: string;
}

export function botHandleFromRequest(req: Request): string {
  return (req.headers.get("x-tra-bot") || "").trim();
}

export async function resolveTenantBot(req: Request): Promise<TenantContext | null> {
  const handle = botHandleFromRequest(req);
  if (!handle) return null;
  try {
    const supabase = getSupabase();
    const { data } = await supabase
      .from("telegram_bots")
      .select("id, owner_id, handle, bot_username, label, status")
      .eq("handle", handle)
      .maybeSingle();
    const bot = data as Pick<TelegramBotRow, "id" | "owner_id" | "handle" | "bot_username" | "label" | "status"> | null;
    if (!bot || bot.status !== "active") return null;
    return {
      botId: bot.id,
      ownerId: bot.owner_id,
      botUsername: bot.bot_username,
      botLabel: bot.label,
      handle: bot.handle,
    };
  } catch {
    return null;
  }
}
