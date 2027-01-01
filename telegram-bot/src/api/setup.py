'''One-page bot activation UI for tra-telegram-bot (Vercel Python function).

Anyone can open /api/setup, paste their own Telegram bot token from @BotFather
and get a working dopieGPT bot in one click: this handler calls Telegram
setWebhook for that token pointing back at /api/webhook with the tenant token
in the query string and a per-token secret_token.

GET /api/setup always renders the token form. If a ?t=<token> is present the
token is only pre-filled in the input box, it is NOT activated until the user
presses the button (so a shared link never activates someone else's bot).
'''

from __future__ import annotations

import hashlib
import hmac
import html
import os
import json
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler

TG = 'https://api.telegram.org/bot'
WEBHOOK = 'https://tra-telegram-bot.vercel.app/api/webhook'
NL = chr(10)


def valid_token(token):
    head, _, tail = token.partition(':')
    if not head.isdigit() or len(head) < 5 or len(head) > 20:
        return False
    if len(tail) < 20 or len(tail) > 80:
        return False
    ok = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-'
    return all(c in ok for c in tail)


def mask(token):
    head, _, tail = token.partition(':')
    if not tail:
        return '***'
    return head + ':****' + tail[-4:]


def post_json(url, payload, timeout=15):
    req = urllib.request.Request(
        url,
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


B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'


def _tenant_key():
    secret = (os.environ.get('WEBHOOK_SECRET') or 'tra-tenant-key').encode()
    return hashlib.sha256(secret).digest()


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


def _keystream(nonce, length):
    key = _tenant_key()
    out = b''
    counter = 0
    while len(out) < length:
        out += hmac.new(key, nonce + counter.to_bytes(4, 'big'), hashlib.sha256).digest()
        counter += 1
    return out[:length]


def tenant_id(token):
    """Same opaque handle as webhook.py: the raw token never goes in the URL."""
    data = token.encode()
    nonce = hashlib.sha256(
        (os.environ.get('WEBHOOK_SECRET') or 'tra-tenant-key').encode() + data
    ).digest()[:8]
    cipher = bytes(a ^ b for a, b in zip(data, _keystream(nonce, len(data))))
    mac = hmac.new(_tenant_key(), nonce + cipher, hashlib.sha256).digest()[:12]
    return _b64e(nonce + mac + cipher)


def activate(token):
    me = post_json(TG + token + '/getMe', {})
    if not me.get('ok'):
        return {
            'ok': False,
            'error': str(me.get('description') or 'Telegram rejected this token'),
        }
    username = ((me.get('result') or {}).get('username') or '').strip()
    if username.lower() in ('traaichatbot',):
        return {'ok': False, 'error': 'This bot is reserved and cannot be used.'}
    secret = hashlib.sha256(token.encode()).hexdigest()[:48]
    query = urllib.parse.urlencode({'id': tenant_id(token)})
    url = WEBHOOK + '?' + query
    res = post_json(
        TG + token + '/setWebhook',
        {
            'url': url,
            'allowed_updates': ['message', 'edited_message', 'callback_query'],
            'secret_token': secret,
            'drop_pending_updates': False,
        },
    )
    if not res.get('ok'):
        return {
            'ok': False,
            'error': str(res.get('description') or 'setWebhook failed'),
        }
    return {'ok': True, 'username': username, 'masked': mask(token)}


PAGE_HEAD = (
    '<!doctype html><html lang="km"><head><meta charset="utf-8">'
    '<meta name="viewport" content="width=device-width, initial-scale=1">'
    '<title>dopieGPT - &#x1797;&#x17d2;&#x1787;&#x17b6;&#x1794;&#x17cb; bot Telegram</title><style>'
    'body{margin:0;padding:24px;font-family:-apple-system,BlinkMacSystemFont,'
    "'Segoe UI',Roboto,'Khmer OS',sans-serif;background:#0f172a;color:#e2e8f0;"
    'display:flex;justify-content:center}main{width:100%;max-width:520px}'
    'h1{font-size:22px;margin:0 0 8px}p{line-height:1.7;color:#94a3b8;'
    'margin:0 0 12px}label{display:block;font-size:13px;margin:18px 0 6px;'
    'color:#cbd5e1}input{width:100%;box-sizing:border-box;padding:12px 14px;'
    'border-radius:10px;border:1px solid #334155;background:#1e293b;'
    'color:#e2e8f0;font-size:15px}button{margin-top:14px;width:100%;'
    'padding:12px 16px;border:0;border-radius:10px;background:#2563eb;color:#fff;'
    'font-size:15px;font-weight:600;cursor:pointer}button:hover{'
    'background:#1d4ed8}.box{margin-top:20px;padding:14px 16px;border-radius:'
    '10px;font-size:14px;line-height:1.7}.ok{background:#052e16;border:1px solid '
    '#166534;color:#bbf7d0}.err{background:#450a0a;border:1px solid #991b1b;'
    'color:#fecaca}a.btn{display:block;margin-top:14px;text-align:center;'
    'padding:12px 16px;border-radius:10px;background:#16a34a;color:#fff;'
    'text-decoration:none;font-weight:600}a.link{color:#60a5fa} '
    'code{background:#1e293b;padding:2px 6px;border-radius:6px}'
    'ol{padding-left:20px;line-height:1.9;color:#94a3b8}'
    '</style></head><body><main>'
)

PAGE_TAIL = '</main></body></html>'


def form_html(note='', token=''):
    note_html = ''
    if note:
        note_html = (
            '<div class="box err">'
            + html.escape(html.unescape(note))
            + '</div>'
        )
    return (
        PAGE_HEAD
        + '<h1>dopieGPT &#x2014; &#x1797;&#x17d2;&#x1787;&#x17b6;&#x1794;&#x17cb; bot Telegram &#x179a;&#x1794;&#x179f;&#x17cb;&#x17a2;&#x17d2;&#x1793;&#x1780;</h1>'
        + '<p>&#x178a;&#x17b6;&#x1780;&#x17cb; token bot &#x179a;&#x1794;&#x179f;&#x17cb;&#x17a2;&#x17d2;&#x1793;&#x1780;&#x1793;&#x17c5;&#x1781;&#x17b6;&#x1784;&#x1780;&#x17d2;&#x179a;&#x17c4;&#x1798; &#x179a;&#x17bd;&#x1785;&#x1785;&#x17bb;&#x1785;&#x1794;&#x17ca;&#x17bc;&#x178f;&#x17bb;&#x1784;&#x17d4; '
        'Bot &#x179a;&#x1794;&#x179f;&#x17cb;&#x17a2;&#x17d2;&#x1793;&#x1780;&#x1793;&#x17b9;&#x1784;&#x1786;&#x17d2;&#x179b;&#x17be;&#x1799;&#x178f;&#x1794;&#x178a;&#x17bc;&#x1785; dopieGPT &#x1797;&#x17d2;&#x179b;&#x17b6;&#x1798;&#x17d7;&#x17d4;</p>'
        + note_html
        + '<form method="post" action="/api/setup">'
        + '<label for="t">Bot token (&#x1796;&#x17b8; @BotFather)</label>'
        + '<input id="t" name="t" value="' + html.escape(token) + '" '
        + 'placeholder="123456789:AAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" '
        + 'autocomplete="off" spellcheck="false">'
        + '<button type="submit">&#x1797;&#x17d2;&#x1787;&#x17b6;&#x1794;&#x17cb; bot &#x179a;&#x1794;&#x179f;&#x17cb;&#x1781;&#x17d2;&#x1789;&#x17bb;&#x17c6;</button>'
        + '</form>'
        + '<ol><li>&#x1794;&#x17be;&#x1780; @BotFather &#x1780;&#x17d2;&#x1793;&#x17bb;&#x1784; Telegram &#x179a;&#x17bd;&#x1785;&#x1795;&#x17d2;&#x1789;&#x17be; /newbot '
        + '(&#x17ac; /token &#x1794;&#x17be;&#x1798;&#x17b6;&#x1793; bot &#x179a;&#x17bd;&#x1785;)</li>'
        + '<li>&#x1785;&#x1798;&#x17d2;&#x179b;&#x1784; token &#x1798;&#x1780;&#x178a;&#x17b6;&#x1780;&#x17cb;&#x1780;&#x17d2;&#x1793;&#x17bb;&#x1784;&#x1794;&#x17d2;&#x179a;&#x17a2;&#x1794;&#x17cb;&#x1781;&#x17b6;&#x1784;&#x179b;&#x17be;</li>'
        + '<li>&#x1785;&#x17bb;&#x1785;&#x1794;&#x17ca;&#x17bc;&#x178f;&#x17bb;&#x1784; &#x179a;&#x17bd;&#x1785;&#x1795;&#x17d2;&#x1789;&#x17be;&#x179f;&#x17b6;&#x179a;&#x1791;&#x17c5; bot &#x179a;&#x1794;&#x179f;&#x17cb;&#x17a2;&#x17d2;&#x1793;&#x1780;</li></ol>'
        + PAGE_TAIL
    )


def ok_html(info):
    username = info.get('username') or ''
    masked = html.escape(info.get('masked') or '')
    body = (
        PAGE_HEAD
        + '<h1>Bot &#x179a;&#x1794;&#x179f;&#x17cb;&#x17a2;&#x17d2;&#x1793;&#x1780;&#x178a;&#x17be;&#x179a;&#x17a0;&#x17be;&#x1799; &#x2705;</h1>'
        + '<div class="box ok">&#x1794;&#x17b6;&#x1793;&#x1797;&#x17d2;&#x1787;&#x17b6;&#x1794;&#x17cb; webhook &#x179f;&#x1798;&#x17d2;&#x179a;&#x17b6;&#x1794;&#x17cb; <code>' + masked
        + '</code>&#x17d4; &#x1795;&#x17d2;&#x1789;&#x17be;&#x179f;&#x17b6;&#x179a;&#x178e;&#x17b6;&#x1798;&#x17bd;&#x1799;&#x1791;&#x17c5; bot &#x179a;&#x1794;&#x179f;&#x17cb;&#x17a2;&#x17d2;&#x1793;&#x1780; &#x179c;&#x17b6;&#x1793;&#x17b9;&#x1784;&#x1786;&#x17d2;&#x179b;&#x17be;&#x1799;&#x1797;&#x17d2;&#x179b;&#x17b6;&#x1798;&#x17d4;</div>'
    )
    if username:
        safe = html.escape(username)
        body += (
            '<a class="btn" href="https://t.me/' + safe + '">Open @' + safe + '</a>'
        )
    body += (
        '<p>&#x1798;&#x17bb;&#x1781;&#x1784;&#x17b6;&#x179a;&#x17d6; /start /help /id /status /clear &#x2014; &#x179f;&#x17b6;&#x179a;&#x1795;&#x17d2;&#x179f;&#x17c1;&#x1784;&#x17d7; '
        'dopie &#x1786;&#x17d2;&#x179b;&#x17be;&#x1799;&#x1787;&#x17c6;&#x1793;&#x17bd;&#x179f;&#x17a2;&#x17d2;&#x1793;&#x1780;&#x17d4;</p>'
        + '<p><a class="link" href="/api/setup">&#x1797;&#x17d2;&#x1787;&#x17b6;&#x1794;&#x17cb; bot &#x1798;&#x17bd;&#x1799;&#x1791;&#x17c0;&#x178f;</a></p>'
    )
    return body + PAGE_TAIL


class handler(BaseHTTPRequestHandler):
    def out(self, status, page):
        raw = page.encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_POST(self):  # noqa: N802
        try:
            n = int(self.headers.get('Content-Length') or 0)
            raw = self.rfile.read(min(n, 4096)).decode('utf-8', 'replace')
        except Exception:
            raw = ''
        form = urllib.parse.parse_qs(raw)
        token = ((form.get('t') or [''])[0] or '').strip()
        if not token:
            self.out(400, form_html('&#x179f;&#x17bc;&#x1798;&#x178a;&#x17b6;&#x1780;&#x17cb; bot token &#x1787;&#x17b6;&#x1798;&#x17bb;&#x1793;&#x179f;&#x17b7;&#x1793;&#x17d4;'))
            return
        if not valid_token(token):
            self.out(
                400,
                form_html(
                    'Token &#x1793;&#x17c1;&#x17c7;&#x1798;&#x17b7;&#x1793;&#x178f;&#x17d2;&#x179a;&#x17bc;&#x179c;&#x1791;&#x1798;&#x17d2;&#x179a;&#x1784;&#x17cb; Telegram &#x1791;&#x17c1;&#x17d4; '
                    '&#x1785;&#x1798;&#x17d2;&#x179b;&#x1784;&#x1798;&#x1780;&#x1791;&#x17b6;&#x17c6;&#x1784;&#x179f;&#x17d2;&#x179a;&#x17bb;&#x1784;&#x1796;&#x17b8; @BotFather&#x17d4;',
                    token,
                ),
            )
            return
        info = activate(token)
        if not info.get('ok'):
            self.out(
                400,
                form_html(str(info.get('error') or 'Setup failed'), token),
            )
            return
        self.out(200, ok_html(info))

    def do_GET(self):  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        q = urllib.parse.parse_qs(parsed.query)
        token = ((q.get('t') or [''])[0] or '').strip()
        if token and valid_token(token):
            self.out(200, form_html('', token))
            return
        if token:
            self.out(200, form_html(''))
            return
        self.out(200, form_html(''))
