'''TRA AI Telegram bot webhook (Vercel Python serverless function).

Env vars on the Vercel project tra-telegram-bot:
  BOT_TOKEN         Telegram bot token from @BotFather
  WEBHOOK_SECRET    secret_token used with setWebhook (verified per request)
  TRA_API_KEY       TRA Cloud AI API key (Bearer)
  TRA_API_URL       optional, default https://traa.cc.cd/api/mcp
  TELEGRAM_ADMIN_ID optional numeric Telegram user id for /admin
'''

from __future__ import annotations

import codecs
import hashlib
import hmac
import json
import os
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlencode, urlparse

TG = 'https://api.telegram.org/bot'
MCP = 'https://traa.cc.cd/api/mcp'
CHAT = 'https://traa.cc.cd/api/chat'
HOOK = 'https://tra-telegram-bot.vercel.app/api/webhook'
API_BASE = 'https://traa.cc.cd'
MAX_LEN = 4096
NL = chr(10)
HINT = 'Reply in the same language as the user. Be thorough when the question needs it.'
HISTORY_TURNS = 6
HISTORY_CHARS = 3000
ASK_TIMEOUT = 55
CHAT_MODEL = 'gemini-3.5-flash-lite'
EDIT_EVERY = 1.5
THINKING = ''.join(chr(c) for c in (6016, 6086, 6038, 6075, 6020, 6018, 6071, 6031,))
LOCKED_BOTS = ('traaichatbot',)
SELF_NAME = {}


def bot_username(token):
    if token in SELF_NAME:
        return SELF_NAME[token]
    me = tg(token, 'getMe', {}, timeout=6)
    name = ''
    if isinstance(me, dict) and me.get('ok'):
        name = ((me.get('result') or {}).get('username') or '').strip().lower()
    SELF_NAME[token] = name
    return name


def is_locked(token):
    return bot_username(token) in LOCKED_BOTS


def api_base():
    """Base URL of the DOPIE site that serves /api/*."""
    url = env('TRA_API_URL', MCP)
    if url == MCP:
        return API_BASE
    if '/api/' in url:
        return url.split('/api/', 1)[0]
    return url


def tenant_bot(handle):
    """Ask the site who owns the bot behind an invite handle.

    DOPIE stores tenant bots in Supabase (telegram_bots). The webhook is a dumb
    relay: it never holds a list of bots, it looks the handle up per message and
    gets back the bot token to answer with. `secret` is the shared server
    password (WEBHOOK_SECRET) so only this webhook can read bot tokens.
    """
    clean = (handle or '').strip()
    if not clean:
        return None
    secret = env('WEBHOOK_SECRET')
    if not secret:
        return None
    req = urllib.request.Request(
        api_base() + '/api/telegram/bot?' + urlencode({
            'handle': clean,
            'secret': secret,
        }),
        headers={'Accept': 'application/json'},
        method='GET',
    )
    try:
        with urllib.request.urlopen(req, timeout=8) as r:
            data = json.loads(r.read().decode('utf-8', 'replace') or '{}')
    except Exception:
        return None
    if not isinstance(data, dict) or not data.get('ok'):
        return None
    token = str(data.get('token') or '').strip()
    if not valid_token(token):
        return None
    return {'token': token, 'owner': str(data.get('owner') or '')}


def valid_token(token):
    head, _, tail = token.partition(':')
    return hidden_check(head, tail)


def hidden_check(head, tail):
    if not head.isdigit() or len(head) < 5 or len(head) > 20:
        return False
    if len(tail) < 20 or len(tail) > 80:
        return False
    ok = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-'
    return all(c in ok for c in tail)


def tenant_secret(token):
    return hashlib.sha256(token.encode()).hexdigest()[:48]


B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'


def _tenant_key():
    return hashlib.sha256(
        (env('WEBHOOK_SECRET') or 'tra-tenant-key').encode()
    ).digest()


def _b64e(raw):
    out = []
    for i in range(0, len(raw), 3):
        block = raw[i:i + 3]
        n = int.from_bytes(block.ljust(3, bytes(1)), 'big')
        bits = bin(n)[2:].zfill(24)
        chunk = bits[:24 if len(block) == 3 else 16 if len(block) == 2 else 8]
        for j in range(0, len(chunk), 6):
            out.append(B64_ALPHABET[int(chunk[j:j + 6], 2)])
    return ''.join(out)


def _b64d(text):
    bits = ''
    for ch in text:
        idx = B64_ALPHABET.find(ch)
        if idx < 0:
            raise ValueError('bad base64url char')
        bits += bin(idx)[2:].zfill(6)
    raw = bytearray()
    for i in range(0, len(bits), 8):
        chunk = bits[i:i + 8]
        if len(chunk) < 8:
            break
        raw.append(int(chunk, 2))
    return bytes(raw)


def _keystream(nonce, length):
    """HMAC-SHA256 counter-mode keystream (stdlib only)."""
    key = _tenant_key()
    out = b''
    counter = 0
    while len(out) < length:
        out += hmac.new(
            key, nonce + counter.to_bytes(4, 'big'), hashlib.sha256
        ).digest()
        counter += 1
    return out[:length]


def tenant_id(token):
    """Encrypted, opaque tenant handle for the webhook URL.

    The raw bot token used to sit in the webhook URL (?t=<token>), so it leaked
    into Telegram's servers, Vercel logs and every proxy log on the way. Now the
    URL carries an HMAC-CTR encryption of the token (plus a MAC) so the token is
    never stored or logged in cleartext, while the server can still decrypt it
    to answer messages.
    """
    data = token.encode()
    nonce = hashlib.sha256(
        (env('WEBHOOK_SECRET') or 'tra-tenant-key').encode() + data
    ).digest()[:8]
    cipher = bytes(a ^ b for a, b in zip(data, _keystream(nonce, len(data))))
    mac = hmac.new(_tenant_key(), nonce + cipher, hashlib.sha256).digest()[:12]
    return _b64e(nonce + mac + cipher)


def token_by_tenant_id(tid):
    """Decrypt and verify a tenant handle produced by tenant_id()."""
    try:
        blob = _b64d(tid)
    except Exception:
        return ''
    if len(blob) < 21:
        return ''
    nonce, mac, cipher = blob[:8], blob[8:20], blob[20:]
    expect = hmac.new(_tenant_key(), nonce + cipher, hashlib.sha256).digest()[:12]
    if not hmac.compare_digest(mac, expect):
        return ''
    token = bytes(a ^ b for a, b in zip(cipher, _keystream(nonce, len(cipher))))
    try:
        text = token.decode()
    except Exception:
        return ''
    return text if valid_token(text) else ''


def inbound_check(path, given):
    """Verify one Telegram update: (ok, secret_token, bot_token, handle).

    Three shapes of webhook URL are accepted, in this order:

      1. ?h=<invite handle>  a DOPIE tenant bot created by an admin invite link.
         The bot token lives in the site database, the handle reveals nothing.
         The per-bot secret is the sha256 of that token, same as everywhere.
      2. ?id=<encrypted>     the legacy self-serve activation on this project
         (token encrypted with WEBHOOK_SECRET inside the URL).
      3. ?t=<raw token>      the oldest form, kept until old bots re-run /setup.
      4. no query at all     the project's own bot (BOT_TOKEN).
    """
    q = parse_qs(urlparse(path).query)
    handle = (q.get('h') or [''])[0].strip()
    if handle:
        bot = tenant_bot(handle)
        if not bot:
            return (False, None, None, None)
        token = bot['token']
        return (
            hmac.compare_digest(given, tenant_secret(token)),
            tenant_secret(token),
            token,
            handle,
        )
    tid = (q.get('id') or [''])[0].strip()
    if tid:
        token = token_by_tenant_id(tid)
        if not token:
            return (False, None, None, None)
        return (
            hmac.compare_digest(given, tenant_secret(token)),
            tenant_secret(token),
            token,
            None,
        )
    tenant = (q.get('t') or [''])[0].strip()
    if tenant:
        if not valid_token(tenant):
            return (False, None, None, None)
        return (
            given == tenant_secret(tenant),
            tenant_secret(tenant),
            tenant,
            None,
        )
    expected = env('WEBHOOK_SECRET')
    return (not expected or given == expected, expected, None, None)


def activate(token):
    if is_locked(token):
        return {'ok': False, 'error': 'This bot is reserved and cannot be used.'}
    me = tg(token, 'getMe', {})
    if not me.get('ok'):
        return {
            'ok': False,
            'error': str(me.get('description') or 'Telegram rejected this token'),
        }
    username = ((me.get('result') or {}).get('username') or '').strip()
    hook_url = HOOK + '?' + urlencode({'id': tenant_id(token)})
    res = tg(
        token,
        'setWebhook',
        {
            'url': hook_url,
            'allowed_updates': ['message', 'edited_message', 'callback_query'],
            'secret_token': tenant_secret(token),
        },
    )
    if not res.get('ok'):
        return {
            'ok': False,
            'error': str(res.get('description') or 'setWebhook failed'),
        }
    return {'ok': True, 'username': username}


def env(name, default=''):
    return (os.environ.get(name) or default).strip()


def tg(token, method, payload, timeout=10):
    req = urllib.request.Request(
        TG + token + '/' + method,
        data=json.dumps(payload).encode(),
        headers={'Content-Type': 'application/json'},
        method='POST',
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode() or '{}')
    except urllib.error.HTTPError as e:
        try:
            return json.loads(e.read().decode() or '{}')
        except Exception:
            return {'ok': False, 'description': 'HTTP ' + str(e.code)}
    except Exception as e:
        return {'ok': False, 'description': str(e)}


def chunks(text):
    text = text.strip()
    out = []
    while text:
        if len(text) <= MAX_LEN:
            out.append(text)
            break
        cut = max(text.rfind(NL, 0, MAX_LEN), text.rfind(' ', 0, MAX_LEN))
        if cut < MAX_LEN // 2:
            cut = MAX_LEN
        out.append(text[:cut].rstrip())
        text = text[cut:].lstrip()
    return out


def send(token, chat_id, text, reply_to=None):
    last_id = None
    for part in chunks(text):
        payload = {'chat_id': chat_id, 'text': part}
        if reply_to:
            payload['reply_to_message_id'] = reply_to
            payload['allow_sending_without_reply'] = True
        res = tg(token, 'sendMessage', payload)
        result = res.get('result') if isinstance(res, dict) else None
        if isinstance(result, dict) and result.get('message_id'):
            last_id = result['message_id']
        reply_to = None
    return last_id


def send_start(token, chat_id):
    if is_locked(token):
        send(
            token,
            chat_id,
            NL.join([
                'Hello! I am dopieGPT.',
                '',
                'Send me any text message and dopie will answer.',
            ]),
        )
        return
    lines = [
        'Hello! I am dopieGPT.',
        '',
        'Send me any text message and dopie will answer.',
        '',
        'To make your own bot like me, press the button below.',
    ]
    tg(
        token,
        'sendMessage',
        {
            'chat_id': chat_id,
            'text': NL.join(lines),
            'reply_markup': {
                'inline_keyboard': [
                    [{'text': 'Create my bot', 'callback_data': 'create'}]
                ]
            },
        },
    )


def send_token_prompt(token, chat_id):
    if is_locked(token):
        send(
            token,
            chat_id,
            'This bot does not create other bots. Send me any text message and I will answer.',
        )
        return
    lines = [
        'To make your own bot like me:',
        '',
        '1. Open @BotFather in Telegram and send /newbot',
        '2. Copy the token bot gives you',
        '3. Send that token here to me',
        '',
        'I will connect your bot and it will answer like dopieGPT.',
    ]
    tg(token, 'sendMessage', {'chat_id': chat_id, 'text': NL.join(lines)})


def ctx_key(token, chat_id):
    """Context is per bot AND per chat.

    Keying only by chat_id meant one user chatting with two different bots
    through the same relay saw the other bot's conversation mixed in.
    """
    return (hashlib.sha256(token.encode()).hexdigest()[:12], chat_id)


def type_loop(token, chat_id, done):
    while not done.is_set():
        tg(token, 'sendChatAction', {'chat_id': chat_id, 'action': 'typing'}, timeout=3)
        done.wait(4.0)



def http_open(req, timeout):
    """urlopen that turns an HTTP error into a readable message.

    urllib raises HTTPError for 4xx/5xx and the body is only readable from the
    exception; without this a 403 shows up as bare "HTTP Error 403: Forbidden"
    and we cannot tell "invalid TRA_API_KEY" (our JSON) from a platform block.
    """
    try:
        return urllib.request.urlopen(req, timeout=timeout)
    except urllib.error.HTTPError as e:
        try:
            body = e.read().decode('utf-8', 'replace')
        except Exception:
            body = ''
        detail = body.strip()[:200]
        raise RuntimeError('HTTP ' + str(e.code) + ': ' + (detail or e.reason)) from None


def ask_tra(prompt, api_key, tenant_handle=None):
    body = {
        'jsonrpc': '2.0',
        'id': 1,
        'method': 'tools/call',
        'params': {'name': 'tra_chat', 'arguments': {'message': prompt}},
    }
    headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
        'Authorization': 'Bearer ' + api_key,
    }
    if tenant_handle:
        headers['X-Tra-Bot'] = tenant_handle
    req = urllib.request.Request(
        env('TRA_API_URL', MCP),
        data=json.dumps(body).encode(),
        headers=headers,
        method='POST',
    )
    with http_open(req, ASK_TIMEOUT) as r:
        raw = r.read().decode('utf-8', 'replace')

    data = None
    s = raw.strip()
    if s.startswith('{'):
        try:
            data = json.loads(s)
        except Exception:
            data = None
    if data is None:
        for line in raw.splitlines():
            line = line.strip()
            if line.startswith('data:') and line[5:].strip().startswith('{'):
                try:
                    data = json.loads(line[5:].strip())
                except Exception:
                    continue
    if not data:
        raise RuntimeError('empty response from TRA API')
    if data.get('error'):
        err = data['error']
        raise RuntimeError(str(err.get('message') if isinstance(err, dict) else err))

    result = data.get('result') or {}
    content = result.get('content') if isinstance(result, dict) else None
    if isinstance(content, list) and content:
        text = NL.join(
            c.get('text', '') for c in content if isinstance(c, dict)
        ).strip()
        if text:
            return text
    if isinstance(result, dict):
        for key in ('text', 'reply', 'output', 'message'):
            value = result.get(key)
            if isinstance(value, str) and value.strip():
                return value.strip()
    raise RuntimeError('unexpected response from TRA API')


def report_identity(token, telegram_id, tg_username, tg_name, chat_id, chat_type,
                    dopie_username=None, tenant_handle=None):
    """Tell the API which Telegram account is talking to this bot.

    Admin needs to see "this Telegram user is this DOPIE account", and the bot
    is the only place the Telegram side is known. Best effort: a failure here
    must never break the reply.

    Without dopie_username it reports the Telegram identity (auto-link by
    numeric id). With dopie_username it also links that DOPIE account.
    Returns True only when the API accepted the call.
    """
    api_key = env('TRA_API_KEY')
    if not api_key or not telegram_id:
        return False
    body = {
        'telegram_id': str(telegram_id),
        'username': tg_username or '',
        'name': tg_name or '',
        'chat_id': str(chat_id),
        'chat_type': chat_type or '',
    }
    if dopie_username:
        body['dopie_username'] = dopie_username
    headers = {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + api_key,
    }
    if tenant_handle:
        headers['X-Tra-Bot'] = tenant_handle
    req = urllib.request.Request(
        api_base() + '/api/telegram/link',
        data=json.dumps(body).encode(),
        headers=headers,
        method='POST',
    )
    try:
        with urllib.request.urlopen(req, timeout=8) as r:
            data = json.loads(r.read().decode('utf-8', 'replace') or '{}')
            return bool(data.get('ok'))
    except Exception:
        return False


def tg_send_raw(token, chat_id, text):
    """Send one message and report whether Telegram accepted it."""
    res = tg(token, 'sendMessage', {'chat_id': chat_id, 'text': text[:MAX_LEN]}, timeout=10)
    if isinstance(res, dict) and res.get('ok'):
        return True
    return False


def find_chat(telegram_value, token):
    """Turn "123456789" or "@username" into a chat id we can message.

    Numeric ids are used directly. A username is resolved from the bot's own
    chat list via getChat (works for users the bot has seen / can reach), with
    the DOPIE telegram_links table as a second source of truth.
    """
    target = (telegram_value or '').strip()
    if not target:
        return None
    if target.isdigit():
        return int(target)
    name = target[1:] if target.startswith('@') else target
    if not name:
        return None
    # 1) the app knows which Telegram id corresponds to this @username
    chat_id = link_chat_id(name, token)
    if chat_id:
        return chat_id
    # 2) Telegram itself (getChat accepts @username for known chats)
    res = tg(token, 'getChat', {'chat_id': '@' + name}, timeout=8)
    if isinstance(res, dict) and res.get('ok'):
        result = res.get('result') or {}
        if result.get('id'):
            return result.get('id')
    return None


def link_chat_id(username, token):
    """Look a DOPIE telegram_links row up by @username (best effort)."""
    api_key = env('TRA_API_KEY')
    secret = env('WEBHOOK_SECRET')
    if not secret:
        return None
    url = (
        api_base()
        + '/api/telegram/link?'
        + urlencode({'username': username, 'secret': secret, 'token': token})
    )
    req = urllib.request.Request(url, headers={'Accept': 'application/json'}, method='GET')
    try:
        with urllib.request.urlopen(req, timeout=8) as r:
            data = json.loads(r.read().decode('utf-8', 'replace') or '{}')
    except Exception:
        return None
    if not isinstance(data, dict) or not data.get('ok'):
        return None
    chat_id = data.get('chat_id') or data.get('telegram_id')
    if isinstance(chat_id, str) and chat_id.isdigit():
        return int(chat_id)
    if isinstance(chat_id, int):
        return chat_id
    return None


def send_request_reply(payload):
    """POST ?action=send — admin answered a request, deliver it by Telegram.

    Body: {telegram: "123"|"@user", text: "..."}
    Tries the project's own bot first, then any tenant bot the app knows, so a
    request coming from a tenant bot's user still gets delivered.
    """
    telegram = str(payload.get('telegram') or '').strip()
    text = str(payload.get('text') or '').strip()
    if not telegram or not text:
        return {'ok': False, 'sent': 0, 'error': 'telegram and text are required'}
    tokens = []
    main = env('BOT_TOKEN')
    if main:
        tokens.append(main)
    for token in tenant_tokens():
        if token not in tokens:
            tokens.append(token)
    sent = 0
    last_error = ''
    for token in tokens:
        chat_id = find_chat(telegram, token)
        if chat_id is None:
            continue
        if tg_send_raw(token, chat_id, text):
            sent += 1
            break
        last_error = 'Telegram rejected the message'
    if sent:
        return {'ok': True, 'sent': sent}
    return {'ok': False, 'sent': 0, 'error': last_error or 'No Telegram chat found for ' + telegram}


def tenant_tokens():
    """Every tenant bot token the app has, so replies can come from any bot."""
    secret = env('WEBHOOK_SECRET')
    if not secret:
        return []
    req = urllib.request.Request(
        api_base() + '/api/telegram/bot?' + urlencode({'list_tokens': '1', 'secret': secret}),
        headers={'Accept': 'application/json'},
        method='GET',
    )
    try:
        with urllib.request.urlopen(req, timeout=8) as r:
            data = json.loads(r.read().decode('utf-8', 'replace') or '{}')
    except Exception:
        return []
    tokens = []
    for item in (data.get('bots') or []) if isinstance(data, dict) else []:
        token = str((item or {}).get('token') or '').strip()
        if valid_token(token):
            tokens.append(token)
    return tokens


def submit_request(user_id, tg_username, tg_name, chat_id, text, kind='request'):
    """A Telegram user filling in the same public request form.

    POSTs to the app's /api/request so the row appears in the King panel with
    the Telegram identity already attached — admin can answer from there and
    the reply is delivered back to this chat.
    """
    body = {
        'kind': kind,
        'name': tg_name or tg_username or str(user_id),
        'message': text,
        'telegram': str(user_id),
        'contact': ('@' + tg_username) if tg_username else '',
    }
    req = urllib.request.Request(
        api_base() + '/api/request',
        data=json.dumps(body).encode(),
        headers={'Content-Type': 'application/json', 'Accept': 'application/json'},
        method='POST',
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            data = json.loads(r.read().decode('utf-8', 'replace') or '{}')
            return bool(data.get('ok'))
    except Exception:
        return False


def clip(text):
    if len(text) > MAX_LEN - 3:
        return '...' + text[-(MAX_LEN - 3):]
    return text


def stream_chat(messages, on_partial, api_key=None, tenant_handle=None):
    payload = {'messages': messages, 'model': CHAT_MODEL}
    headers = {'Content-Type': 'application/json'}
    # /api/chat is not open: it needs a signed-in session or an API key.
    key = api_key if api_key is not None else env('TRA_API_KEY')
    if key:
        headers['Authorization'] = 'Bearer ' + key
    if tenant_handle:
        headers['X-Tra-Bot'] = tenant_handle
    req = urllib.request.Request(
        env('TRA_CHAT_URL', CHAT),
        data=json.dumps(payload).encode(),
        headers=headers,
        method='POST',
    )
    dec = codecs.getincrementaldecoder('utf-8')('replace')
    with http_open(req, ASK_TIMEOUT) as r:
        status = getattr(r, 'status', 200)
        if status != 200:
            raw = r.read().decode('utf-8', 'replace')
            raise RuntimeError('chat HTTP ' + str(status) + ' ' + raw[:160])
        read1 = getattr(r, 'read1', r.read)
        acc = []
        last = 0.0
        while True:
            chunk = read1(256)
            if not chunk:
                break
            piece = dec.decode(chunk)
            if not piece:
                continue
            acc.append(piece)
            now = time.time()
            if now - last >= EDIT_EVERY:
                last = now
                on_partial(''.join(acc))
    return ''.join(acc).strip()


def handle(update, token_override=None, tenant_handle=None):
    token = (token_override or '').strip() or env('BOT_TOKEN')
    if not token:
        return
    # Tenant bot = a customer's own bot connected by admin invite link. It has no
    # TRA_API_KEY of its own: the shared key answers for it and everything it
    # does is filed under `tenant_handle`, so it shows up on the owner's DOPIE
    # account and in the King panel exactly like our own bot.
    shared_key = env('TRA_API_KEY')
    if tenant_handle:
        api_key = shared_key
        tenant_header = {'X-Tra-Bot': tenant_handle}
    else:
        api_key = env('TRA_API_KEY')
        tenant_header = {}
    cq = update.get('callback_query')
    if isinstance(cq, dict):
        cq_chat = ((cq.get('message') or {}).get('chat') or {}).get('id')
        answer = {'callback_query_id': cq.get('id')}
        if is_locked(token):
            answer['text'] = 'This bot does not create other bots.'
        tg(token, 'answerCallbackQuery', answer)
        if cq_chat is not None and not is_locked(token) and not tenant_handle:
            send_token_prompt(token, cq_chat)
        return
    msg = update.get('message') or update.get('edited_message')
    if not isinstance(msg, dict):
        return
    chat_id = (msg.get('chat') or {}).get('id')
    text = msg.get('text')
    if chat_id is None or not isinstance(text, str) or not text.strip():
        return

    text = text.strip()
    reply_to = msg.get('message_id')
    sender = msg.get('from') or {}
    user_id = str(sender.get('id') or '')
    chat = msg.get('chat') or {}
    chat_type = str(chat.get('type') or 'private').lower()
    is_group = chat_type in ('group', 'supergroup')

    cmd = text.split()[0].split('@')[0].lower() if text.startswith('/') else ''

    tg_username = str(sender.get('username') or '')
    tg_name = ' '.join(
        p for p in (sender.get('first_name') or '', sender.get('last_name') or '') if p
    ).strip()

    # Admin sees which Telegram account maps to which DOPIE account. Report on
    # every message so the mapping stays fresh (auto-link by numeric id).
    if cmd != '/username':
        report_identity(
            token, user_id, tg_username, tg_name, chat_id, chat_type,
            tenant_handle=tenant_handle,
        )

    # /username <dopie username> links this Telegram account to that DOPIE
    # account explicitly, so admin can see both sides for the same person.
    if cmd == '/username':
        parts = text.split(None, 1)
        wanted = parts[1].strip().lower() if len(parts) > 1 else ''
        if not wanted:
            send(token, chat_id, 'Usage: /username <your dopie username>', reply_to)
            return
        if report_identity(
            token, user_id, tg_username, tg_name, chat_id, chat_type,
            dopie_username=wanted, tenant_handle=tenant_handle,
        ):
            send(
                token,
                chat_id,
                'Linked: ' + wanted + ' <-> Telegram ' + user_id,
                reply_to,
            )
        else:
            send(token, chat_id, 'Could not link. Ask admin to check.', reply_to)
        return

    ai_prompt = ''
    if cmd == '/ai':
        bits = text.split(None, 1)
        ai_prompt = bits[1].strip() if len(bits) > 1 else ''
        if not ai_prompt:
            ref = msg.get('reply_to_message') or {}
            ref_text = ref.get('text') if isinstance(ref, dict) else ''
            if isinstance(ref_text, str) and ref_text.strip():
                ai_prompt = ref_text.strip()
        if not ai_prompt:
            send(token, chat_id, 'Usage: /ai <question>', reply_to)
            return
    if is_group and not ai_prompt:
        own = bot_username(token)
        low = text.lower()
        mentioned = bool(own) and ('@' + own) in low
        ref = msg.get('reply_to_message') or {}
        ref_from = (ref.get('from') or {}) if isinstance(ref, dict) else {}
        ref_self = bool(own) and str(ref_from.get('username') or '').lower() == own
        if not (mentioned or ref_self):
            if cmd in ('/setup', '/form', '/connect', '/link', '/newbot', '/bot'):
                send(
                    token,
                    chat_id,
                    'Open a private chat with me to set up a bot.',
                )
            elif cmd in ('/start', '/help'):
                send(token, chat_id, 'Send /ai <question> to ask dopie.')
            elif cmd == '/clear':
                CONTEXT.pop(ctx_key(token, chat_id), None)
                send(token, chat_id, 'Conversation cleared.')
            elif cmd == '/id':
                send(token, chat_id, 'Your Telegram user id: ' + user_id)
            return
        if mentioned and own:
            idx = low.find('@' + own)
            ai_prompt = (text[:idx] + text[idx + len(own) + 1:]).strip()
        if not ai_prompt:
            ref_text = ref.get('text') if isinstance(ref, dict) else ''
            if isinstance(ref_text, str) and ref_text.strip():
                ai_prompt = ref_text.strip()
        if not ai_prompt:
            send(token, chat_id, 'Usage: /ai <question>', reply_to)
            return

    if cmd in ('/start', '/help') and not ai_prompt:
        if tenant_handle:
            send(
                token,
                chat_id,
                NL.join([
                    'Hello! I am dopieGPT.',
                    '',
                    'Send me any text message and dopie will answer.',
                ]),
            )
        else:
            send_start(token, chat_id)
        return
    if cmd == '/id':
        send(token, chat_id, 'Your Telegram user id: ' + user_id)
        return
    if cmd == '/status':
        send(
            token,
            chat_id,
            NL.join([
                'TRA AI bot is online.',
                'TRA_API_URL: ' + env('TRA_API_URL', MCP),
                'TRA_API_KEY configured: ' + ('yes' if env('TRA_API_KEY') else 'NO'),
            ]),
        )
        return
    if cmd == '/clear':
        CONTEXT.pop(ctx_key(token, chat_id), None)
        send(token, chat_id, 'Conversation cleared.')
        return
    if cmd == '/request':
        bits = text.split(None, 1)
        wanted_text = bits[1].strip() if len(bits) > 1 else ''
        if not wanted_text:
            send(
                token,
                chat_id,
                NL.join([
                    'បំពេញពាក្យសុំ / Request form',
                    '',
                    'វាយ: /request <សរសេរអ្វីដែលអ្នកចង់សុំ>',
                    '',
                    'Admin នឹងឃើញពាក្យសុំរបស់អ្នក ហើយឆ្លើយតបមកអ្នកនៅទីនេះវិញ។',
                ]),
                reply_to,
            )
            return
        ok = submit_request(user_id, tg_username, tg_name, chat_id, wanted_text)
        if ok:
            send(
                token,
                chat_id,
                NL.join([
                    'បានផ្ញើពាក្យសុំហើយ ✅',
                    'Admin នឹងឆ្លើយតបមកអ្នកនៅទីនេះវិញ។',
                ]),
                reply_to,
            )
        else:
            send(token, chat_id, 'ផ្ញើមិនបានទេ។ សូមព្យាយាមម្តេចទៀត។', reply_to)
        return
    if cmd == '/admin':
        admin = env('TELEGRAM_ADMIN_ID')
        ok = bool(admin) and admin == user_id
        send(token, chat_id, ('chat_id=' + str(chat_id)) if ok else 'Admin only.')
        return

    if cmd in ('/setup', '/form', '/connect', '/link', '/newbot', '/bot'):
        if tenant_handle:
            send(
                token,
                chat_id,
                'This bot is already connected to a DOPIE account. '
                'Send any text message and dopie will answer.',
            )
            return
        if is_group:
            send(token, chat_id, 'Open a private chat with me to set up a bot.')
            return
        send_token_prompt(token, chat_id)
        return
    if (
        not tenant_handle
        and not is_group
        and text.lower() in ('setup', 'form', 'connect', 'link', 'newbot')
    ):
        send_token_prompt(token, chat_id)
        return

    if ai_prompt:
        text = ai_prompt
    elif is_group:
        return

    if (
        not tenant_handle
        and not is_group
        and ' ' not in text
        and valid_token(text)
    ):
        if is_locked(token):
            send(
                token,
                chat_id,
                'This bot does not create other bots. Send me any text message and I will answer.',
            )
            return
        if text == token:
            send(token, chat_id, 'That is my own token. Send me a different bot token.')
            return
        if is_locked(text):
            send(token, chat_id, 'That bot cannot be used here. Send a different bot token.')
            return
        tg(token, 'deleteMessage', {'chat_id': chat_id, 'message_id': reply_to})
        info = activate(text)
        if info.get('ok'):
            uname = info.get('username') or ''
            lines = ['Your bot is live.']
            if uname:
                lines.append('Open: https://t.me/' + uname)
            lines.append(
                'Send any message to that bot and it will answer like dopieGPT.'
            )
            send(token, chat_id, NL.join(lines))
        else:
            send(token, chat_id, 'Setup failed: ' + str(info.get('error')))
        return

    if not api_key:
        send(token, chat_id, 'TRA API key is not configured on the bot.', reply_to)
        return

    key = ctx_key(token, chat_id)
    if len(CONTEXT) > 200 and key not in CONTEXT:
        CONTEXT.clear()
    history = CONTEXT.setdefault(key, [])
    seen = [
        {'role': m['role'], 'content': m['content'][-HISTORY_CHARS:]}
        for m in history
    ]
    prompt = text
    if seen:
        prompt = NL.join([
            'Conversation so far:',
            NL.join(m['role'] + ': ' + m['content'] for m in seen),
            '',
            'user: ' + text,
        ])
    prompt = prompt + NL + NL + HINT

    done = threading.Event()
    try:
        threading.Thread(
            target=type_loop, args=(token, chat_id, done), daemon=True
        ).start()
    except Exception:
        pass

    msgs = [
        {'role': m['role'], 'content': m['content'][-HISTORY_CHARS:]}
        for m in history
    ]
    msgs.append({'role': 'user', 'content': text + NL + NL + HINT})

    mid = send(token, chat_id, THINKING, reply_to)
    reply = ''
    state = {'last': 0.0, 'text': THINKING}
    if mid:

        def on_partial(partial):
            now = time.time()
            if now - state['last'] < EDIT_EVERY:
                return
            body = partial.strip()
            if not body:
                return
            body = clip(body)
            if body == state['text']:
                return
            state['last'] = now
            state['text'] = body
            tg(
                token,
                'editMessageText',
                {'chat_id': chat_id, 'message_id': mid, 'text': body},
            )

        try:
            reply = stream_chat(
                msgs, on_partial, api_key=api_key, tenant_handle=tenant_handle,
            )
        except Exception:
            reply = ''
    if not reply:
        try:
            reply = stream_chat(
                msgs, lambda t: None, api_key=api_key, tenant_handle=tenant_handle,
            )
        except Exception:
            reply = ''
    if not reply:
        try:
            reply = ask_tra(prompt, api_key, tenant_handle=tenant_handle)
        except Exception as e:
            done.set()
            if mid:
                tg(
                    token,
                    'editMessageText',
                    {
                        'chat_id': chat_id,
                        'message_id': mid,
                        'text': 'TRA AI error: ' + str(e)[:MAX_LEN - 64],
                    },
                )
            else:
                send(token, chat_id, 'TRA AI error: ' + str(e), reply_to)
            return
    done.set()

    parts = chunks(reply)
    if mid:
        if parts[0] != state['text']:
            tg(
                token,
                'editMessageText',
                {'chat_id': chat_id, 'message_id': mid, 'text': parts[0]},
            )
        for part in parts[1:]:
            tg(token, 'sendMessage', {'chat_id': chat_id, 'text': part})
    else:
        send(token, chat_id, reply, reply_to)
    history.append({'role': 'user', 'content': text})
    history.append({'role': 'assistant', 'content': reply})
    del history[:-HISTORY_TURNS * 2]


CONTEXT = {}


class handler(BaseHTTPRequestHandler):
    def out(self, status, body):
        raw = json.dumps(body).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):  # noqa: N802
        token = env('BOT_TOKEN')
        secret = env('WEBHOOK_SECRET')
        q = parse_qs(urlparse(self.path).query)
        action = (q.get('action') or [''])[0]
        if action and (not secret or (q.get('secret') or [''])[0] != secret):
            self.out(401, {'ok': False, 'error': 'unauthorized'})
            return
        body = {
            'ok': True,
            'service': 'tra-telegram-bot',
            'bot_token': bool(token),
            'tra_api_key': bool(env('TRA_API_KEY')),
            'tra_api_key_prefix': env('TRA_API_KEY')[:14],
            'tra_api_key_sha12': hashlib.sha256(
                env('TRA_API_KEY').encode()
            ).hexdigest()[:12],
            'webhook_url': HOOK,
        }
        hook_t = (q.get('t') or [''])[0].strip()
        if action == 'sethook' and hook_t and valid_token(hook_t):
            res = tg(
                hook_t,
                'setWebhook',
                {
                    'url': HOOK + '?' + urlencode({'id': tenant_id(hook_t)}),
                    'allowed_updates': [
                        'message',
                        'edited_message',
                        'callback_query',
                    ],
                    'secret_token': tenant_secret(hook_t),
                },
            )
            body['sethook'] = {
                'ok': res.get('ok'),
                'description': res.get('description'),
            }
            body['tenant'] = hook_t.split(':')[0] + ':****'
        if action == 'setup' and token:
            hook = {
                'url': HOOK,
                'allowed_updates': ['message', 'edited_message', 'callback_query'],
                'secret_token': secret,
            }
            body['setWebhook'] = tg(token, 'setWebhook', hook)
        if action == 'selftest':
            key = env('TRA_API_KEY')
            if not key:
                body['mcp'] = {'ok': False, 'error': 'TRA_API_KEY not set'}
            else:
                try:
                    body['mcp'] = {'ok': True, 'reply': ask_tra('Say pong', key)[:200]}
                except Exception as e:
                    body['mcp'] = {'ok': False, 'error': str(e)}
            try:
                got = stream_chat(
                    [{'role': 'user', 'content': 'Say pong'}], lambda t: None
                )[:200]
                body['chat_stream'] = {'ok': bool(got), 'reply': got}
            except Exception as e:
                body['chat_stream'] = {'ok': False, 'error': str(e)}
            body['selftest'] = {
                'ok': bool(
                    body.get('mcp', {}).get('ok')
                    or body.get('chat_stream', {}).get('ok')
                ),
                'primary': 'chat_stream',
                'fallback': 'mcp',
            }
        check_id = (q.get('id') or [''])[0].strip()
        if check_id:
            tid_token = token_by_tenant_id(check_id)
            if tid_token:
                token = tid_token
                body['tenant'] = tid_token.split(':')[0] + ':****'
        check_handle = (q.get('handle') or q.get('h') or [''])[0].strip()
        if check_handle:
            bot = tenant_bot(check_handle)
            body['tenant_bot'] = {
                'ok': bool(bot),
                'owner': (bot or {}).get('owner', ''),
                'bot': ((bot or {}).get('token', '').split(':')[0] + ':****') if bot else '',
            }
            if bot:
                token = bot['token']
        if token:
            info = tg(token, 'getWebhookInfo', {}, timeout=8)
            r = info.get('result') or {}
            body['telegram'] = {
                'ok': info.get('ok'),
                'url': r.get('url'),
                'pending': r.get('pending_update_count'),
                'error_date': r.get('last_error_date'),
                'error': r.get('last_error_message'),
            }
        self.out(200, body)

    def do_POST(self):  # noqa: N802
        q = parse_qs(urlparse(self.path).query)
        action = (q.get('action') or [''])[0]

        # ---- admin reply delivery: the app POSTs here, not Telegram.
        if action == 'send':
            secret = env('WEBHOOK_SECRET')
            given = (
                self.headers.get('X-Webhook-Secret')
                or self.headers.get('X-Telegram-Bot-Api-Secret-Token')
                or (q.get('secret') or [''])[0]
                or ''
            ).strip()
            if secret and not hmac.compare_digest(given, secret):
                self.out(401, {'ok': False, 'error': 'unauthorized'})
                return
            try:
                n = int(self.headers.get('Content-Length') or 0)
                payload = json.loads(self.rfile.read(n).decode() or '{}') if n > 0 else {}
            except Exception:
                payload = {}
            try:
                result = send_request_reply(payload)
            except Exception as e:
                result = {'ok': False, 'sent': 0, 'error': str(e)}
            self.out(200 if result.get('ok') else 502, result)
            return

        given = (self.headers.get('X-Telegram-Bot-Api-Secret-Token') or '').strip()
        ok, expected, bot_token, tenant_handle = inbound_check(self.path, given)
        if not ok:
            self.out(401, {'ok': False, 'error': 'unauthorized'})
            return
        try:
            n = int(self.headers.get('Content-Length') or 0)
            update = json.loads((self.rfile.read(n) if n > 0 else b'{}').decode() or '{}')
        except Exception:
            update = {}
        try:
            handle(update, bot_token or None, tenant_handle=tenant_handle)
        except Exception:
            pass
        self.out(200, {'ok': True})
