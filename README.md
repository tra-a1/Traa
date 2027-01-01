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

