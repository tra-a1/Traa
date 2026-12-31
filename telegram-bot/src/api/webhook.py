'''TRA AI Telegram bot webhook (Vercel Python serverless function).

Env vars on the Vercel project tra-telegram-bot:
  BOT_TOKEN         Telegram bot token from @BotFather
  WEBHOOK_SECRET    secret_token used with setWebhook (verified per request)
  TRA_API_KEY       TRA Cloud AI API key (Bearer)
  TRA_API_URL       optional, default https://traa.cc.cd/api/mcp
  TELEGRAM_ADMIN_ID optional numeric Telegram user id for /admin
'''

from __future__ import annotations

import json
import os
import threading
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlparse

TG = 'https://api.telegram.org/bot'
MCP = 'https://traa.cc.cd/api/mcp'
HOOK = 'https://tra-telegram-bot.vercel.app/api/webhook'
MAX_LEN = 4096
NL = chr(10)
HINT = 'Reply briefly and directly in the same language as the user.'
HISTORY_TURNS = 6
ENTRY_CHARS = 400
ASK_TIMEOUT = 25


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
    for part in chunks(text):
        payload = {'chat_id': chat_id, 'text': part}
        if reply_to:
            payload['reply_to_message_id'] = reply_to
            payload['allow_sending_without_reply'] = True
        tg(token, 'sendMessage', payload)
        reply_to = None


def type_loop(token, chat_id, done):
    while not done.is_set():
        tg(token, 'sendChatAction', {'chat_id': chat_id, 'action': 'typing'}, timeout=3)
        done.wait(4.0)


def ask_tra(prompt, api_key):
    body = {
        'jsonrpc': '2.0',
        'id': 1,
        'method': 'tools/call',
        'params': {'name': 'tra_chat', 'arguments': {'message': prompt}},
    }
    req = urllib.request.Request(
        env('TRA_API_URL', MCP),
        data=json.dumps(body).encode(),
        headers={
            'Content-Type': 'application/json',
            'Accept': 'application/json, text/event-stream',
            'Authorization': 'Bearer ' + api_key,
        },
        method='POST',
    )
    with urllib.request.urlopen(req, timeout=ASK_TIMEOUT) as r:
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


def handle(update):
    token = env('BOT_TOKEN')
    if not token:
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
    user_id = str((msg.get('from') or {}).get('id') or '')
    cmd = text.split()[0].split('@')[0].lower() if text.startswith('/') else ''

    if cmd in ('/start', '/help'):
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
        CONTEXT.pop(chat_id, None)
        send(token, chat_id, 'Conversation cleared.')
        return
    if cmd == '/admin':
        admin = env('TELEGRAM_ADMIN_ID')
        ok = bool(admin) and admin == user_id
        send(token, chat_id, ('chat_id=' + str(chat_id)) if ok else 'Admin only.')
        return

    api_key = env('TRA_API_KEY')
    if not api_key:
        send(token, chat_id, 'TRA API key is not configured on the bot.', reply_to)
        return

    if len(CONTEXT) > 200 and chat_id not in CONTEXT:
        CONTEXT.clear()
    history = CONTEXT.setdefault(chat_id, [])
    prompt = text
    if history:
        prompt = NL.join([
            'Conversation so far:',
            NL.join(m['role'] + ': ' + m['content'][:ENTRY_CHARS] for m in history),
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
    try:
        reply = ask_tra(prompt, api_key)
    except Exception as e:
        done.set()
        send(token, chat_id, 'TRA AI error: ' + str(e), reply_to)
        return
    done.set()

    send(token, chat_id, reply, reply_to)
    history.append({'role': 'user', 'content': text})
    history.append({'role': 'assistant', 'content': reply[:ENTRY_CHARS]})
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
            'webhook_url': HOOK,
        }
        if action == 'setup' and token:
            hook = {
                'url': HOOK,
                'allowed_updates': ['message', 'edited_message'],
                'secret_token': secret,
            }
            body['setWebhook'] = tg(token, 'setWebhook', hook)
        if action == 'selftest':
            key = env('TRA_API_KEY')
            if not key:
                body['selftest'] = {'ok': False, 'error': 'TRA_API_KEY not set'}
            else:
                try:
                    body['selftest'] = {'ok': True, 'reply': ask_tra('Say pong', key)[:200]}
                except Exception as e:
                    body['selftest'] = {'ok': False, 'error': str(e)}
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
        expected = env('WEBHOOK_SECRET')
        given = (self.headers.get('X-Telegram-Bot-Api-Secret-Token') or '').strip()
        if expected and given != expected:
            self.out(401, {'ok': False, 'error': 'unauthorized'})
            return
        try:
            n = int(self.headers.get('Content-Length') or 0)
            update = json.loads((self.rfile.read(n) if n > 0 else b'{}').decode() or '{}')
        except Exception:
            update = {}
        try:
            handle(update)
        except Exception:
            pass
        self.out(200, {'ok': True})
