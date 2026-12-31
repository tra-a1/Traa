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
import html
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


def activate(token):
    me = post_json(TG + token + '/getMe', {})
    if not me.get('ok'):
        return {
            'ok': False,
            'error': str(me.get('description') or 'Telegram rejected this token'),
        }
    username = ((me.get('result') or {}).get('username') or '').strip()
    secret = hashlib.sha256(token.encode()).hexdigest()[:48]
    query = urllib.parse.urlencode({'t': token})
    url = WEBHOOK + '?' + query
    res = post_json(
        TG + token + '/setWebhook',
        {
            'url': url,
            'allowed_updates': ['message', 'edited_message'],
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
    '<title>dopieGPT - ភ្ជាប់ bot Telegram</title><style>'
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
        note_html = '<div class="box err">' + html.escape(note) + '</div>'
    return (
        PAGE_HEAD
        + '<h1>dopieGPT — ភ្ជាប់ bot Telegram របស់អ្នក</h1>'
        + '<p>ដាក់ token bot របស់អ្នកនៅខាងក្រោម រួចចុចប៊ូតុង។ '
        'Bot របស់អ្នកនឹងឆ្លើយតបដូច dopieGPT ភ្លាមៗ។</p>'
        + note_html
        + '<form method="post" action="/api/setup">'
        + '<label for="t">Bot token (ពី @BotFather)</label>'
        + '<input id="t" name="t" value="' + html.escape(token) + '" '
        + 'placeholder="123456789:AAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" '
        + 'autocomplete="off" spellcheck="false">'
        + '<button type="submit">ភ្ជាប់ bot របស់ខ្ញុំ</button>'
        + '</form>'
        + '<ol><li>បើក @BotFather ក្នុង Telegram រួចផ្ញើ /newbot '
        + '(ឬ /token បើមាន bot រួច)</li>'
        + '<li>ចម្លង token មកដាក់ក្នុងប្រអប់ខាងលើ</li>'
        + '<li>ចុចប៊ូតុង រួចផ្ញើសារទៅ bot របស់អ្នក</li></ol>'
        + PAGE_TAIL
    )


def ok_html(info):
    username = info.get('username') or ''
    masked = html.escape(info.get('masked') or '')
    body = (
        PAGE_HEAD
        + '<h1>Bot របស់អ្នកដើរហើយ ✅</h1>'
        + '<div class="box ok">បានភ្ជាប់ webhook សម្រាប់ <code>' + masked
        + '</code>។ ផ្ញើសារណាមួយទៅ bot របស់អ្នក វានឹងឆ្លើយភ្លាម។</div>'
    )
    if username:
        safe = html.escape(username)
        body += (
            '<a class="btn" href="https://t.me/' + safe + '">Open @' + safe + '</a>'
        )
    body += (
        '<p>មុខងារ៖ /start /help /id /status /clear — សារផ្សេងៗ '
        'dopie ឆ្លើយជំនួសអ្នក។</p>'
        + '<p><a class="link" href="/api/setup">ភ្ជាប់ bot មួយទៀត</a></p>'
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
            self.out(400, form_html('សូមដាក់ bot token ជាមុនសិន។'))
            return
        if not valid_token(token):
            self.out(
                400,
                form_html(
                    'Token នេះមិនត្រូវទម្រង់ Telegram ទេ។ '
                    'ចម្លងមកទាំងស្រុងពី @BotFather។',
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
