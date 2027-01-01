-- TRA / DOPIE Supabase schema.
-- This file matches exactly what the app code queries (table + column names).
-- Safe to re-run: everything is IF NOT EXISTS / ADD COLUMN IF NOT EXISTS.
-- Server routes use SUPABASE_SERVICE_ROLE_KEY, which bypasses RLS.

-- ---------------------------------------------------------------- API users
-- Login is username + password (email is optional contact info only).
-- user_code is the 8-character mixed public ID (e.g. 7k3m9x2p) shown to the
-- owner and to admins (King panel); id stays the internal UUID used by every FK.
-- Older rows may still hold the legacy D-0001 counter form, which is also fine.
CREATE TABLE IF NOT EXISTS tra_api_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE,
  user_code TEXT UNIQUE,
  email TEXT,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE tra_api_users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';
ALTER TABLE tra_api_users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE tra_api_users ADD COLUMN IF NOT EXISTS username TEXT;
ALTER TABLE tra_api_users ADD COLUMN IF NOT EXISTS user_code TEXT;
ALTER TABLE tra_api_users ALTER COLUMN email DROP NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS tra_api_users_username_key ON tra_api_users (lower(username));
CREATE UNIQUE INDEX IF NOT EXISTS tra_api_users_user_code_key ON tra_api_users (user_code);

-- 8-character mixed ID generator (letters + digits, at least one of each).
-- Kept in SQL so an operator can backfill rows without the app running.
CREATE OR REPLACE FUNCTION tra_make_user_code() RETURNS TEXT AS $$
DECLARE
  letters TEXT := 'abcdefghijkmnpqrstuvwxyz';
  digits  TEXT := '23456789';
  alphabet TEXT := 'abcdefghijkmnpqrstuvwxyz23456789';
  out TEXT := '';
  i INT;
BEGIN
  out := substr(letters, 1 + floor(random() * length(letters))::int, 1)
      || substr(digits,  1 + floor(random() * length(digits))::int, 1);
  FOR i IN 3..8 LOOP
    out := out || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  END LOOP;
  -- shuffle so the guaranteed letter/digit are not always first
  RETURN (SELECT string_agg(ch, '' ORDER BY random()) FROM regexp_split_to_table(out, '') AS ch);
END;
$$ LANGUAGE plpgsql VOLATILE;


-- ---------------------------------------------------------------- API keys
CREATE TABLE IF NOT EXISTS tra_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES tra_api_users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  key_prefix TEXT NOT NULL,
  key_hash TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  rate_limit_per_min INTEGER NOT NULL DEFAULT 60,
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE tra_api_keys ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';
ALTER TABLE tra_api_keys ADD COLUMN IF NOT EXISTS rate_limit_per_min INTEGER NOT NULL DEFAULT 60;
ALTER TABLE tra_api_keys ADD COLUMN IF NOT EXISTS last_used_at TIMESTAMPTZ;

-- ---------------------------------------------------------------- API logs
CREATE TABLE IF NOT EXISTS tra_api_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key_id UUID REFERENCES tra_api_keys(id) ON DELETE SET NULL,
  user_id UUID REFERENCES tra_api_users(id) ON DELETE SET NULL,
  method TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  status_code INTEGER NOT NULL,
  latency_ms INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE tra_api_logs ADD COLUMN IF NOT EXISTS key_id UUID REFERENCES tra_api_keys(id) ON DELETE SET NULL;
ALTER TABLE tra_api_logs ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES tra_api_users(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS tra_api_logs_key_created ON tra_api_logs(key_id, created_at);
CREATE INDEX IF NOT EXISTS tra_api_logs_user_created ON tra_api_logs(user_id, created_at);

-- ---------------------------------------------------------------- MCP servers
CREATE TABLE IF NOT EXISTS tra_mcp_servers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  transport TEXT NOT NULL DEFAULT 'streamable_http',
  auth_type TEXT NOT NULL DEFAULT 'none',
  auth_token TEXT,
  status TEXT NOT NULL DEFAULT 'disconnected',
  tools JSONB NOT NULL DEFAULT '[]'::jsonb,
  disabled_tools JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_connected_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE tra_mcp_servers ADD COLUMN IF NOT EXISTS disabled_tools JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE tra_mcp_servers ADD COLUMN IF NOT EXISTS last_connected_at TIMESTAMPTZ;

-- ---------------------------------------------------------------- telegram links
-- Maps a Telegram account to a DOPIE account so admin sees both identities
-- together. Display data only: it is never accepted as a login credential.
CREATE TABLE IF NOT EXISTS telegram_links (
  telegram_id TEXT PRIMARY KEY,
  telegram_username TEXT,
  telegram_name TEXT,
  dopie_username TEXT,
  chat_id TEXT,
  chat_type TEXT,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS telegram_links_dopie_username ON telegram_links(dopie_username);

-- ---------------------------------------------------------------- memories
CREATE TABLE IF NOT EXISTS dopie_memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_name TEXT NOT NULL,
  fact TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- profile_name holds the account username (older rows may hold an email).

-- ---------------------------------------------------------------- chat sessions
-- updated_at is a millisecond epoch (bigint) so the client can write it directly.
CREATE TABLE IF NOT EXISTS chat_sessions (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL DEFAULT 'New Chat',
  model TEXT NOT NULL DEFAULT 'gemini-3.5-flash-lite',
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at BIGINT NOT NULL DEFAULT 0,
  user_id UUID REFERENCES tra_api_users(id) ON DELETE CASCADE
);
ALTER TABLE chat_sessions ADD COLUMN IF NOT EXISTS model TEXT NOT NULL DEFAULT 'gemini-3.5-flash-lite';
ALTER TABLE chat_sessions ADD COLUMN IF NOT EXISTS messages JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE chat_sessions ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES tra_api_users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS chat_sessions_user_updated ON chat_sessions(user_id, updated_at DESC);

-- ---------------------------------------------------------------- khmer words
CREATE TABLE IF NOT EXISTS khmer_words (
  id BIGSERIAL PRIMARY KEY,
  word TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------- admin bootstrap
-- One-shot admin claim: the first successful signup with ADMIN_EMAIL +
-- ADMIN_PASSWORD fills in claimed_by, and no one can claim it again.
-- One-shot admin bootstrap. claimed_by points at tra_api_users (this app has no
-- Supabase Auth users, so it must NOT reference auth.users).
CREATE TABLE IF NOT EXISTS admin_bootstrap_claim (
  singleton BOOLEAN PRIMARY KEY DEFAULT true CHECK (singleton),
  token_hash TEXT,
  claimed_by UUID REFERENCES tra_api_users(id) ON DELETE SET NULL,
  claimed_at TIMESTAMPTZ
);
INSERT INTO admin_bootstrap_claim (singleton) VALUES (true)
  ON CONFLICT (singleton) DO NOTHING;

-- ---------------------------------------------------------------- RLS
ALTER TABLE tra_api_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE tra_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE tra_api_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE tra_mcp_servers ENABLE ROW LEVEL SECURITY;
ALTER TABLE dopie_memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE khmer_words ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_bootstrap_claim ENABLE ROW LEVEL SECURITY;
ALTER TABLE telegram_links ENABLE ROW LEVEL SECURITY;

-- Server-only access: the anon/publishable key gets nothing, the service role
-- key bypasses RLS. (The old "Allow all for service" policies were USING(true)
-- FOR ALL TO public, which exposed every table to the publishable key.)
DROP POLICY IF EXISTS "Allow all for service" ON tra_api_users;
DROP POLICY IF EXISTS "Allow all for service" ON tra_api_keys;
DROP POLICY IF EXISTS "Allow all for service" ON tra_api_logs;
DROP POLICY IF EXISTS "Allow all for service" ON tra_mcp_servers;
DROP POLICY IF EXISTS "Allow all for service" ON dopie_memories;
DROP POLICY IF EXISTS "Allow public access to chat_sessions" ON chat_sessions;

-- ---------------------------------------------------------------- telegram bots
-- A Telegram bot connected to a DOPIE account through an admin-issued invite
-- link. The bot token itself is never stored in clear: bot_token_enc holds it
-- encrypted (AES-256-GCM, key derived from SESSION_SECRET) and token_hash is
-- sha256(token) so we can detect duplicates and look a bot up without decrypting.
-- handle is the opaque ?id= value baked into the bot's webhook URL.
CREATE TABLE IF NOT EXISTS telegram_bots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES tra_api_users(id) ON DELETE CASCADE,
  handle TEXT UNIQUE NOT NULL,
  token_hash TEXT UNIQUE NOT NULL,
  bot_token_enc TEXT NOT NULL,
  bot_id TEXT,
  bot_username TEXT,
  label TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS telegram_bots_owner ON telegram_bots(owner_id);
ALTER TABLE telegram_bots ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';
ALTER TABLE telegram_bots ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ;
ALTER TABLE telegram_bots ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------- bot invites
-- One admin-issued link = the right to connect ONE Telegram bot to ONE DOPIE
-- account. Limited by max_uses + expires_at and revocable at any time.
CREATE TABLE IF NOT EXISTS bot_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  note TEXT,
  created_by UUID REFERENCES tra_api_users(id) ON DELETE SET NULL,
  max_uses INTEGER NOT NULL DEFAULT 1,
  uses INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ,
  revoked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at TIMESTAMPTZ,
  last_used_by UUID REFERENCES tra_api_users(id) ON DELETE SET NULL
);
ALTER TABLE bot_invites ADD COLUMN IF NOT EXISTS revoked BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE bot_invites ADD COLUMN IF NOT EXISTS uses INTEGER NOT NULL DEFAULT 0;
ALTER TABLE bot_invites ADD COLUMN IF NOT EXISTS max_uses INTEGER NOT NULL DEFAULT 1;
ALTER TABLE bot_invites ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for service" ON bot_invites;

-- ---------------------------------------------------------------- requests
-- Public form ("បំពេញពាក្យសុំ"): anyone can submit without an account; the row
-- shows up in the King panel and admin answers it from there. If the visitor
-- left a Telegram id or @username, admin's answer is delivered to them by the
-- Telegram bot and the reply text is stored on the row.
CREATE TABLE IF NOT EXISTS bot_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL DEFAULT 'request',
  topic TEXT,
  name TEXT,
  contact TEXT,
  telegram TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  reply TEXT,
  replied_at TIMESTAMPTZ,
  replied_by UUID REFERENCES tra_api_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE bot_requests ADD COLUMN IF NOT EXISTS topic TEXT;
ALTER TABLE bot_requests ADD COLUMN IF NOT EXISTS contact TEXT;
ALTER TABLE bot_requests ADD COLUMN IF NOT EXISTS telegram TEXT;
ALTER TABLE bot_requests ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'new';
ALTER TABLE bot_requests ADD COLUMN IF NOT EXISTS reply TEXT;
ALTER TABLE bot_requests ADD COLUMN IF NOT EXISTS replied_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS bot_requests_created ON bot_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS bot_requests_status ON bot_requests(status);
CREATE INDEX IF NOT EXISTS bot_requests_telegram ON bot_requests(telegram);
ALTER TABLE bot_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for service" ON bot_requests;
