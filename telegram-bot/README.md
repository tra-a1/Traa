# tra-telegram-bot (Vercel)

Telegram webhook bot for TRA AI, deployed as a Python serverless function on the
Vercel project `tra-telegram-bot` (team `tra-a1's projects`).

## Live endpoint

- `GET  https://tra-telegram-bot.vercel.app/api/webhook`
  health check + Telegram `getWebhookInfo` (shows whether the webhook is set)
- `POST https://tra-telegram-bot.vercel.app/api/webhook`
  Telegram updates (verified with `X-Telegram-Bot-Api-Secret-Token`)

**Public activation page:** `https://tra-telegram-bot.vercel.app/api/setup` —
anyone can paste their own @BotFather token and get a working dopieGPT bot in one
click (the page calls Telegram `setWebhook` for that token, pointing it at
`/api/webhook?t=<token>` with a per-bot `secret_token`). No server-side storage:
the token lives only in the webhook URL Telegram calls.

Admin/setup actions (GET, require `?secret=<WEBHOOK_SECRET>`):

- `?action=setup` — calls Telegram `setWebhook` for the bot
- `?action=selftest` — calls TRA AI twice: `/api/mcp` (`tra_chat`) and the
  streaming `/api/chat` path, and returns both replies

## Vercel environment variables (production)

| Key | Purpose |
| --- | --- |
| `BOT_TOKEN` | Telegram bot token from @BotFather |
| `WEBHOOK_SECRET` | `secret_token` used with `setWebhook`, checked on every POST |
| `TRA_API_KEY` | Bearer key for the TRA Cloud AI MCP endpoint |
| `TRA_API_URL` | optional, default `https://traa.cc.cd/api/mcp` (fallback path) |
| `TRA_CHAT_URL` | optional, default `https://traa.cc.cd/api/chat` (fast streaming path) |
| `TELEGRAM_ADMIN_ID` | optional numeric Telegram user id allowed to use `/admin` |

## Files

```
src/api/webhook.py       Telegram webhook handler (serves BOT_TOKEN or ?t=<tenant token>)
src/api/setup.py         Public activation page (/api/setup) for anyone's bot token
src/requirements.txt     no third-party dependencies
.python-version          pins Python 3.12
```

Only `api/webhook.py` (at `src/api/webhook.py` in this folder) and `requirements.txt`
are uploaded to Vercel; keep this folder in sync with what is deployed.

## Tenant bots (`?h=<handle>`)

The same webhook also serves customer bots created through an admin invite link
(`https://traa.cc.cd/connect/bot?invite=<code>`). Their webhook URL is
`https://tra-telegram-bot.vercel.app/api/webhook?h=<handle>` with per-bot
`secret_token = sha256(bot_token)[:48]`.

- The raw token is never in this project or its URL: the webhook asks
  `GET https://traa.cc.cd/api/telegram/bot?handle=<handle>&secret=<WEBHOOK_SECRET>`
  for it once per update (the lookup endpoint is 404 for anything else).
- Tenant bots have no `TRA_API_KEY` of their own. They answer with the shared
  key and send `X-Tra-Bot: <handle>`, so usage, Telegram links and the chat
  session land on the bot owner's DOPIE account (and in the King panel).
- Self-serve `/setup` / pasting another bot token is refused on a tenant bot.

## Commands

`/start`, `/help`, `/id`, `/status`, `/clear`, `/ai` — any other text message is
answered by TRA AI (Dopie). Replies longer than 4096 characters are split
automatically into several messages.

**Groups:** the bot answers only when addressed: `/ai <question>`,
`/ai@<botusername> <question>`, `@<botusername> <question>`, or a reply to one of
its messages. `/ai` without text uses the replied-to message as the question.
Ordinary group chatter is ignored (so it is safe to make the bot a group admin);
`/setup` inside a group replies "Open a private chat with me to set up a bot." To
let the bot see `/ai` in a group it must be a group admin (or have privacy mode
disabled in @BotFather).

## Latency design

- The reply is **streamed** from `POST https://traa.cc.cd/api/chat` (Gemini
  `generateContentStream`) and the bot edits one Telegram message every ~1.5 s, so
  text starts appearing before the model has finished.
- A `...` placeholder is sent immediately so the user sees the bot is working;
  `sendChatAction` typing runs in a background thread and never blocks the reply.
- If the streaming path fails, the bot falls back to the non-streaming MCP
  `tra_chat` call, so behaviour degrades gracefully.
- Chat memory sent upstream is capped: last 6 turns, 400 characters per message,
  plus a "reply briefly" hint to keep answers short and fast.

## Deploy

The Vercel project `tra-telegram-bot` is **not linked to GitHub** (no repository
connection), so pushes to `tra-a1/Traa` do not redeploy it. Deploy one of these ways:

1. Vercel dashboard → project `tra-telegram-bot` → upload/paste the two files, or
2. With the Vercel CLI from this folder:

   ```bash
   cd telegram-bot
   vercel link   # choose tra-a1's projects -> tra-telegram-bot
   vercel deploy --prod
   ```

   Note: when deploying through the CLI/API the file paths are relative to the
   project root, i.e. `api/webhook.py` and `requirements.txt` (the `src/` prefix in
   this repo is only the folder layout for the Python runtime).

## After deploying

```bash
# 1. health + webhook state
curl -sS https://tra-telegram-bot.vercel.app/api/webhook

# 2. AI backend self test (replace secret)
curl -sS "https://tra-telegram-bot.vercel.app/api/webhook?action=selftest&secret=<WEBHOOK_SECRET>"

# 3. re-register the Telegram webhook with the secret (replace secret)
curl -sS "https://tra-telegram-bot.vercel.app/api/webhook?action=setup&secret=<WEBHOOK_SECRET>"
```
