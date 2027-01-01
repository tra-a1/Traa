# TRA AI

Minimal, modern, premium AI assistant built with Next.js, TypeScript, Tailwind CSS, and Google Gemini API.

## Features

- **Minimal White & Black UI**: Clean ChatGPT-inspired interface optimized for mobile and desktop.
- **5-Key Gemini Rotation**: Server-side `/api/chat` route automatically rotates across `GEMINI_API_KEY_1` through `GEMINI_API_KEY_5` when quota or rate limits are reached.
- **Streaming Responses**: Real-time token streaming with Stop Generating and Regenerate support.
- **Markdown & Code Highlighting**: Rich Markdown rendering with syntax-highlighted, copyable code blocks.
- **Multimodal Input**: Upload images and files for analysis.
- **Bilingual**: Fluent in Khmer (ភាសាខ្មែរ) and English.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   ```bash
   cp .env.example .env.local
   ```
   Add up to 5 Google Gemini API keys in `.env.local`:
   ```env
   GEMINI_API_KEY_1=your_key_1
   GEMINI_API_KEY_2=your_key_2
   GEMINI_API_KEY_3=your_key_3
   GEMINI_API_KEY_4=your_key_4
   GEMINI_API_KEY_5=your_key_5
   ```

3. Run development server:
   ```bash
   npm run dev
   ```

4. Build for production:
   ```bash
   npm run build
   npm start
   ```

### Required Server Environment Variables
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only, never expose to browser)
- `SESSION_SECRET`
- `ADMIN_USERNAME` / `ADMIN_PASSWORD` — used once to claim the admin account (see below)

### Accounts: username + password, with an auto ID

- Signing up takes a **username** and a **password**; email is optional.
  Username rules: 3-32 characters, `a-z 0-9 . _ -` (stored lowercase).
- Every account is given an 8-character mixed ID (letters + digits, e.g.
  `7k3m9x2p`) that is shown under the user's name in the app and in the King
  panel. It is random (not a counter), so it does not reveal how many accounts
  exist. Older `D-0001`-style codes still work for linking. The UUID `id` stays
  internal.
- `/api/auth/login` accepts the username (an email is still accepted and mapped).
- Memory rows (`dopie_memories.profile_name`) are keyed by username.

### Telegram identity (visible to admin)

When someone talks to the Telegram bot, the bot reports their Telegram ID to
`POST /api/telegram/link` (Bearer `TRA_API_KEY`). The King panel users table
shows the Telegram ID next to the DOPIE account. To link explicitly, the user
sends `/username <dopie username>` in the bot's private chat.

### Customer bots (invite flow)

Admin can let someone else run "a bot like ours" without giving them an API key
or any code:

1. King panel → **Telegram Bots** → create a **6-character code**.
   Rules are fixed: one use, expires after **24 hours**, and it connects
   exactly **one bot** — as soon as a bot is attached the code is dead. Admin can
   still revoke/delete it early.
2. The customer opens `https://traa.cc.cd/connect/bot` (the link
   `?invite=<code>` pre-fills the code), types the 6-character code, creates a
   DOPIE account there (or signs in), and pastes the token from @BotFather.
3. `/api/connect/bot` validates the token with Telegram `getMe`, points that
   bot's webhook at `https://tra-telegram-bot.vercel.app/api/webhook?h=<handle>`
   with a per-bot `secret_token` (`sha256(token)[:48]`), and stores the token
   **encrypted** (AES-256-GCM, key derived from `SESSION_SECRET`) in
   `telegram_bots` — it is never stored in clear and never returned by any API.
4. Incoming updates on that bot: the webhook resolves `?h=<handle>` through
   `GET /api/telegram/bot?handle=...&secret=<WEBHOOK_SECRET>` (so tenant bots
   need no env var of their own) and answers with DOPIE's shared key,
   sending `X-Tra-Bot: <handle>` on `/api/chat`, `/api/mcp` and
   `/api/telegram/link`. Those routes then file the API log, the Telegram
   identity link and the chat session under the **bot owner's** account, so
   admin sees everything in the King panel exactly like any other account.

Tables: `telegram_bots` (owner, handle, encrypted token, username, status) and
`bot_invites` (6-char code, uses/max_uses=1, expires_at = created + 24 h, revoked).

### Public request form (no account)

Anyone can write to the owner without signing up: the form lives at
`/request` (also linked from the chat attach menu), and the same text can be
sent from inside Telegram with `/request <message>`.

- `POST /api/request` — public, rate limited 6 per 10 min per IP. Stores
  `kind`, `name`, `contact`, `telegram` (numeric id, `@username` or a
  `t.me/...` link, normalised), `message` (3–3000 chars). Returns
  `{ ok, id, telegram, message }`.
- Admin sees them in the King panel → **ពាក្យសុំ**: list, filter by status
  (`new` / `read` / `replied` / `closed`), read the message, write an answer.
- `GET /api/king/requests` list + counts, `PATCH` `{ id, status }`,
  `DELETE ?id=`, and `POST { id, reply }` which stores the answer and sends it
  to the visitor's Telegram. The status only becomes `replied` when Telegram
  actually accepted the message; the response carries
  `{ ok, delivered: { ok, sent, error }, request }`.
- Delivery goes app → bot webhook: `POST {TELEGRAM_BOT_BASE_URL}/api/webhook?action=send`
  with `X-Webhook-Secret`. The webhook resolves a numeric id directly and an
  `@username` through `GET /api/telegram/link?username=&secret=` (then
  `getChat`), and tries `BOT_TOKEN` followed by every tenant bot token from
  `GET /api/telegram/bot?list_tokens=1&secret=` — so replies can reach users of
  customer bots too.

Table: `bot_requests` (kind, topic, name, contact, telegram, message, status,
reply, replied_at, replied_by, created_at).

### Security model (important)

- `/api/chat` requires a signed-in session cookie **or** a TRA API key
  (`Authorization: Bearer tra_live_...`); it is no longer an open endpoint.
- Disabled accounts (`tra_api_users.is_active = false`) are rejected on API keys
  **and** on existing session cookies.
- **Admin bootstrap**: the first signup that matches `ADMIN_USERNAME` (or the
  local part of `ADMIN_EMAIL`) and `ADMIN_PASSWORD` claims the
  `admin_bootstrap_claim` row and gets `role=admin`.
  The row is claimed exactly once — afterwards no signup can become admin, even
  with the same email. If you have not claimed it yet, do so now.
- Rate limits: signup 10/10min, login 8/10min per IP + 5/10min per account,
  admin login 5/min, `/api/chat` 20/min. These are per serverless instance.
- Database tables are server-only: the `anon`/publishable key has no read or
  write policy on any TRA table (run `supabase/schema.sql` to apply).

