"""Telegram Business "Chat Automation" bot (aiogram 3).

Replies to private chats on behalf of the connected business account.

Env: see .env.example     Run: python main.py
"""
from __future__ import annotations

import asyncio
import hashlib
import logging
import time
from collections import deque

from aiogram import Bot, Dispatcher, F, Router
from aiogram.enums import ChatAction
from aiogram.exceptions import TelegramBadRequest, TelegramRetryAfter
from aiogram.filters import Command, CommandObject
from aiogram.types import (
    BusinessConnection,
    BusinessMessagesDeleted,
    Message,
)

import ai
from config import Config, load
from db import Store

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
log = logging.getLogger("bizbot")

cfg: Config = load()
store = Store(cfg.db_path)

biz = Router(name="business")
owner = Router(name="owner")

# chat_id -> unix ts of the last incoming customer message (24h window guard)
last_incoming: dict[int, int] = {}


# --------------------------------------------------------------------------- helpers
def owner_id() -> int:
    """The ONLY allowed business owner.

    OWNER_ID from the environment is authoritative. We deliberately do not fall
    back to "whoever connected last": with no OWNER_ID configured there is no
    owner at all and every business connection is refused, so a stranger can
    never attach their Telegram Business to this bot and spend the OpenAI key.
    """
    return int(cfg.owner_id or 0)


def is_owner(message: Message) -> bool:
    own = owner_id()
    return bool(own) and message.from_user is not None and message.from_user.id == own


class Limiter:
    """Simple sliding-window limiter (per chat)."""

    def __init__(self, per_minute: int) -> None:
        self.per_minute = max(1, per_minute)
        self._hits: dict[int, deque] = {}

    def allow(self, key: int) -> bool:
        now = time.time()
        window = self._hits.setdefault(key, deque())
        while window and now - window[0] > 60:
            window.popleft()
        if len(window) >= self.per_minute:
            return False
        window.append(now)
        return True


limiter = Limiter(cfg.rate_per_minute)


def split_text(text: str, limit: int = 4096) -> list[str]:
    text = text.strip()
    if not text:
        return []
    if len(text) <= limit:
        return [text]
    parts: list[str] = []
    while text:
        if len(text) <= limit:
            parts.append(text)
            break
        cut = text.rfind("\n", 0, limit)
        if cut < limit // 2:
            cut = text.rfind(" ", 0, limit)
        if cut < limit // 2:
            cut = limit
        parts.append(text[:cut].rstrip())
        text = text[cut:].lstrip()
    return parts


def connection_can_reply(conn: BusinessConnection) -> bool:
    """Business rights: `rights.can_reply` (Bot API 7.2+), fallback `can_reply`."""
    rights = getattr(conn, "rights", None)
    if rights is not None and getattr(rights, "can_reply", None) is not None:
        return bool(rights.can_reply)
    return bool(getattr(conn, "can_reply", False))


async def safe_send(bot: Bot, **kwargs):
    """sendMessage with RetryAfter/BadRequest handling."""
    for _ in (1, 2):
        try:
            return await bot.send_message(**kwargs)
        except TelegramRetryAfter as exc:
            await asyncio.sleep(exc.retry_after + 1)
        except TelegramBadRequest as exc:
            log.warning("sendMessage failed: %s", exc)
            return None
        except Exception as exc:  # noqa: BLE001
            log.warning("sendMessage error: %s", exc)
            return None
    return None


async def refresh_connection(bot: Bot, connection_id: str):
    """Return the stored connection row, refreshing it from Telegram if stale."""
    row = store.get_connection(connection_id)
    fresh = row and int(row["updated_at"]) > int(time.time()) - 300
    if fresh:
        return row
    try:
        conn = await bot.get_business_connection(connection_id)
    except Exception as exc:  # noqa: BLE001
        log.warning("getBusinessConnection failed: %s", exc)
        return row
    store.save_connection(
        connection_id=conn.id,
        owner_id=conn.user.id,
        user_chat_id=conn.user_chat_id,
        can_reply=connection_can_reply(conn),
        is_enabled=conn.is_enabled,
    )
    return store.get_connection(conn.id)


# --------------------------------------------------------------------------- business
@biz.business_connection()
async def on_business_connection(conn: BusinessConnection, bot: Bot) -> None:
    allowed = connection_can_reply(conn)
    own = owner_id()
    if not own or conn.user.id != own:
        log.warning(
            "REFUSED business_connection id=%s from user=%s (owner is %s) "
            "-> not stored, not used",
            conn.id,
            conn.user.id,
            own or "NOT CONFIGURED",
        )
        store.forget_connection(conn.id)
        try:
            await bot.send_message(
                conn.user_chat_id or conn.user.id,
                "This bot is private and cannot reply for your account.",
            )
        except Exception:  # noqa: BLE001
            pass
        return
    store.save_connection(
        connection_id=conn.id,
        owner_id=conn.user.id,
        user_chat_id=conn.user_chat_id,
        can_reply=allowed,
        is_enabled=conn.is_enabled,
    )
    log.info(
        "business_connection id=%s owner=%s enabled=%s can_reply=%s",
        conn.id,
        conn.user.id,
        conn.is_enabled,
        allowed,
    )
    text = (
        "Telegram Business connected.\n"
        "enabled: %s\ncan_reply: %s\n\n"
        "Commands: /on /off /prompt /pause /status"
        % (conn.is_enabled, allowed)
    )
    try:
        await bot.send_message(conn.user_chat_id or conn.user.id, text)
    except Exception as exc:  # noqa: BLE001
        log.info("owner notify skipped: %s", exc)


@biz.business_message()
async def on_business_message(message: Message, bot: Bot) -> None:
    await handle_business_message(message, bot, edited=False)


@biz.edited_business_message()
async def on_edited_business_message(message: Message, bot: Bot) -> None:
    await handle_business_message(message, bot, edited=True)


@biz.deleted_business_messages()
async def on_deleted_business_messages(event: BusinessMessagesDeleted) -> None:
    store.clear_history(event.chat.id)
    log.info("deleted_business_messages chat=%s -> history cleared", event.chat.id)


async def handle_business_message(message: Message, bot: Bot, edited: bool) -> None:
    sender = message.from_user
    chat_id = message.chat.id if message.chat else 0

    def skip(reason: str, **extra) -> None:
        """Log every skipped business_message with the reason."""
        tail = "".join(" %s=%s" % (k, v) for k, v in extra.items())
        log.info(
            "skip business_message chat=%s msg=%s sender=%s edited=%s reason=%s%s",
            chat_id,
            message.message_id,
            getattr(sender, "id", None),
            edited,
            reason,
            tail,
        )

    try:
        conn_id = message.business_connection_id
        if not conn_id or sender is None:
            skip("missing_connection_or_sender")
            return

        # Never react to a message sent by a bot — including our own replies.
        if message.sender_business_bot is not None or sender.is_bot:
            skip("bot_sender")
            return

        row = await refresh_connection(bot, conn_id)
        if not row:
            skip("unknown_connection", conn=conn_id)
            return
        own = owner_id()
        if not own or int(row["owner_id"] or 0) != own:
            skip("not_owner_connection", conn=conn_id, owner=row["owner_id"])
            return

        # Owner sent a message manually => the human answered => optionally pause.
        if sender.id == own:
            if store.was_sent(message.message_id):
                skip("own_bot_reply")
                return
            if edited:
                skip("owner_edited_message")
                return
            if cfg.manual_pause_minutes > 0:
                until = store.pause(chat_id, cfg.manual_pause_minutes * 60)
                log.info(
                    "owner replied manually chat=%s -> paused %s min (until %s)",
                    chat_id,
                    cfg.manual_pause_minutes,
                    time.strftime("%H:%M", time.localtime(until)),
                )
            else:
                log.info(
                    "owner replied manually chat=%s -> no pause (MANUAL_PAUSE_MINUTES=0)",
                    chat_id,
                )
            skip("owner_manual_reply")
            return

        # Connection must be enabled and allowed to reply.
        if not row["is_enabled"]:
            skip("connection_disabled", conn=conn_id)
            return
        if not row["can_reply"]:
            skip("no_can_reply_right", conn=conn_id)
            return
        if store.get_setting("enabled", "1") != "1":
            skip("bot_switched_off")
            return

        # Private chats only.
        if message.chat.type != "private":
            skip("not_private_chat", chat_type=message.chat.type)
            return

        body = (message.text or message.caption or "").strip()
        if not body:
            skip("no_text")
            return

        if store.is_paused(chat_id):
            skip("chat_paused")
            return

        # Dedupe: same message + same text => skip; edited text => answer again.
        digest = hashlib.sha256(body.encode("utf-8")).hexdigest()[:16]
        if not store.mark_processed(chat_id, message.message_id, digest):
            skip("duplicate")
            return

        # 24-hour activity window.
        now = int(time.time())
        msg_ts = int(message.date.timestamp()) if message.date else now
        if now - msg_ts > cfg.window_hours * 3600:
            skip("outside_window", age_s=now - msg_ts)
            return
        last_incoming[chat_id] = max(last_incoming.get(chat_id, msg_ts), msg_ts)
        if now - last_incoming[chat_id] > cfg.window_hours * 3600:
            skip("outside_window")
            return

        # Rate limit per chat.
        if not limiter.allow(chat_id):
            skip("rate_limited")
            return

        # Build the conversation.
        style = (store.get_setting("prompt") or "").strip() or cfg.default_prompt
        messages = [
            {"role": "system", "content": style + "\n" + ai.language_hint(body)}
        ]
        messages += store.get_history(chat_id, cfg.history_turns * 2)
        messages.append({"role": "user", "content": body})

        # Typing indicator (best effort) — also uses business_connection_id.
        try:
            await bot.send_chat_action(
                chat_id=chat_id,
                action=ChatAction.TYPING,
                business_connection_id=conn_id,
            )
        except Exception:  # noqa: BLE001
            pass

        # Ask the model.
        try:
            reply = await ai.chat(cfg, messages)
        except Exception as exc:  # noqa: BLE001
            log.warning("AI error chat=%s: %s", chat_id, exc)
            skip("ai_error", error=str(exc)[:120])
            return

        # Send as the business account: business_connection_id is required.
        delivered = 0
        for chunk in split_text(reply):
            sent = await safe_send(
                bot,
                chat_id=chat_id,
                text=chunk,
                business_connection_id=conn_id,
            )
            if sent is None:
                break
            store.remember_sent(sent.message_id)
            delivered += 1
        if not delivered:
            skip("send_failed")
            return

        store.add_history(chat_id, "user", body)
        store.add_history(chat_id, "assistant", reply)
        store.prune_history(chat_id, keep=cfg.history_turns * 6)
        log.info(
            "replied chat=%s msg=%s chunks=%s chars=%s",
            chat_id,
            message.message_id,
            delivered,
            len(reply),
        )
    except Exception:  # noqa: BLE001
        log.exception("business message handler failed")


# --------------------------------------------------------------------------- owner chat
HELP = (
    "dopieGPT Business Bot\n\n"
    "/status — connections, prompt, enabled, recent chats\n"
    "/on — allow auto replies\n"
    "/off — stop auto replies\n"
    "/prompt <text> — set the reply style ( /prompt reset )\n"
    "/pause <chat_id> [minutes] — pause one conversation\n"
    "/resume <chat_id> — unpause\n"
    "/clear <chat_id> — forget the history of one chat\n"
    "/id — show your Telegram user id"
)


@owner.message(Command("start"), F.chat.type == "private")
@owner.message(Command("help"), F.chat.type == "private")
async def cmd_help(message: Message) -> None:
    await message.answer(HELP)


@owner.message(Command("id"), F.chat.type == "private")
async def cmd_id(message: Message) -> None:
    await message.answer("Your Telegram user id: %s" % message.from_user.id)


@owner.message(Command("on"), F.chat.type == "private")
async def cmd_on(message: Message) -> None:
    if not is_owner(message):
        return
    store.set_setting("enabled", "1")
    await message.answer("Bot replies: ON")


@owner.message(Command("off"), F.chat.type == "private")
async def cmd_off(message: Message) -> None:
    if not is_owner(message):
        return
    store.set_setting("enabled", "0")
    await message.answer("Bot replies: OFF")


@owner.message(Command("prompt"), F.chat.type == "private")
async def cmd_prompt(message: Message, command: CommandObject) -> None:
    if not is_owner(message):
        return
    text = (command.args or "").strip()
    if not text:
        current = (store.get_setting("prompt") or "").strip() or cfg.default_prompt
        await message.answer(
            "Current prompt:\n%s\n\nUse /prompt <text> or /prompt reset" % current
        )
        return
    if text.lower() == "reset":
        store.set_setting("prompt", "")
        await message.answer("Prompt reset to default.")
        return
    store.set_setting("prompt", text)
    await message.answer("Prompt saved (%d chars)." % len(text))


@owner.message(Command("pause"), F.chat.type == "private")
async def cmd_pause(message: Message, command: CommandObject) -> None:
    if not is_owner(message):
        return
    args = (command.args or "").split()
    if not args:
        await message.answer("Usage: /pause <chat_id> [minutes]")
        return
    try:
        target = int(args[0])
        minutes = int(args[1]) if len(args) > 1 else cfg.pause_minutes
    except ValueError:
        await message.answer("Usage: /pause <chat_id> [minutes]")
        return
    until = store.pause(target, minutes * 60)
    await message.answer(
        "Paused chat %s for %s min (until %s)"
        % (target, minutes, time.strftime("%H:%M", time.localtime(until)))
    )


@owner.message(Command("resume"), F.chat.type == "private")
async def cmd_resume(message: Message, command: CommandObject) -> None:
    if not is_owner(message):
        return
    args = (command.args or "").split()
    if not args:
        await message.answer("Usage: /resume <chat_id>")
        return
    try:
        target = int(args[0])
    except ValueError:
        await message.answer("Usage: /resume <chat_id>")
        return
    store.resume(target)
    await message.answer("Resumed chat %s" % target)


@owner.message(Command("clear"), F.chat.type == "private")
async def cmd_clear(message: Message, command: CommandObject) -> None:
    if not is_owner(message):
        return
    args = (command.args or "").split()
    if not args:
        await message.answer("Usage: /clear <chat_id>")
        return
    try:
        target = int(args[0])
    except ValueError:
        await message.answer("Usage: /clear <chat_id>")
        return
    store.clear_history(target)
    await message.answer("History cleared for chat %s" % target)


@owner.message(Command("status"), F.chat.type == "private")
async def cmd_status(message: Message) -> None:
    if not is_owner(message):
        return
    lines = [
        "enabled: %s" % ("ON" if store.get_setting("enabled", "1") == "1" else "OFF"),
        "owner: %s" % (owner_id() or "unknown"),
        "model: %s" % cfg.openai_model,
        "prompt: %s" % (((store.get_setting("prompt") or "").strip()) or "(default)"),
        "pause: %s min" % cfg.pause_minutes,
        "manual pause: %s"
        % (
            "%s min" % cfg.manual_pause_minutes
            if cfg.manual_pause_minutes > 0
            else "disabled"
        ),
    ]
    for row in store.connections():
        lines.append(
            "connection %s... owner=%s enabled=%s can_reply=%s"
            % (
                str(row["connection_id"])[:12],
                row["owner_id"],
                bool(row["is_enabled"]),
                bool(row["can_reply"]),
            )
        )
    recent = store.recent_chats(6)
    if recent:
        lines.append(
            "recent chats: "
            + ", ".join(str(r["chat_id"]) for r in recent)
            + "  (use these ids with /pause)"
        )
    await message.answer("\n".join(lines))


# --------------------------------------------------------------------------- runtime
async def run_health_server(port: int) -> None:
    """Tiny HTTP health endpoint so Render (free web service) can keep us alive."""
    from aiohttp import web

    async def health(_request):
        return web.Response(text="ok")

    app = web.Application()
    app.router.add_get("/", health)
    app.router.add_get("/health", health)
    runner = web.AppRunner(app)
    await runner.setup()
    site = web.TCPSite(runner, "0.0.0.0", port)
    await site.start()
    log.info("health server listening on :%s", port)


async def main() -> None:
    if not cfg.bot_token:
        raise SystemExit("BOT_TOKEN is empty — copy .env.example to .env first")
    if not cfg.openai_api_key:
        log.warning("OPENAI_API_KEY is empty: AI replies will fail")
    if not cfg.owner_id:
        raise SystemExit(
            "OWNER_ID is empty — set it in .env (send /id to the bot and paste "
            "your Telegram user id). Without it every business connection is refused."
        )

    bot = Bot(token=cfg.bot_token)
    dp = Dispatcher()
    dp.include_router(biz)
    dp.include_router(owner)
    store.prune()

    allowed_updates = [
        "message",
        "edited_message",
        "business_connection",
        "business_message",
        "edited_business_message",
        "deleted_business_messages",
    ]

    background = []
    if cfg.port:
        background.append(asyncio.create_task(run_health_server(cfg.port)))

    try:
        await bot.delete_webhook(drop_pending_updates=False)
        await dp.start_polling(
            bot,
            allowed_updates=allowed_updates,
            polling_timeout=25,
        )
    finally:
        for task in background:
            task.cancel()
        await bot.session.close()


if __name__ == "__main__":
    asyncio.run(main())
