# tg-business-bot — Telegram Chat Automation (Secretary Mode)

Bot Telegram ដែលឆ្លើយសារជំនួសអ្នកក្នុង **Telegram Business / Chat Automation**។
អ្នកភ្ជាប់ bot ក្នុង Telegram → Settings → Telegram Business → Chatbots
រួច bot ឆ្លើយសារផ្ទាល់ខ្លួនជំនួស account របស់អ្នក ដោយប្រើ AI
(OpenAI-compatible API)។

- សរសេរដោយ **aiogram 3** (async, polling)
- ដំណើរការលើ **Termux (Android)** និង deploy ទៅ **Render**
- ប្រវត្តិសន្ទនាខ្លីៗ ក្នុង **SQLite**
- ឆ្លើយតាមភាសារបស់អ្នកផ្ញើ (ខ្មែរ / អង់គ្លេស)
- Rate limit + error handling

---

## ឯកសារ

```
main.py          bot + handlers + rate limit + health server
config.py        អាន .env
db.py            SQLite (connections, settings, history, pauses, dedupe)
ai.py            OpenAI-compatible client
requirements.txt
.env.example
render.yaml      Render deploy (web service + worker option)
Procfile         សម្រាប់ Railway / Koyeb
```

---

## ជំហាន ១ — តម្រូវការជាមុន

| ត្រូវការ | កំណត់សម្គាល់ |
| --- | --- |
| **Telegram Premium** | Telegram Business / Chat Automation ត្រូវការ Premium |
| **Bot token** | ពី @BotFather |
| **API key** | OpenAI / OpenRouter / Gemini (OpenAI-compatible) |

## ជំហាន ២ — បង្កើត bot ក្នុង @BotFather

1. បើក Telegram → ស្វែងរក **@BotFather** → ចុច **Start**
2. ផ្ញើ `/newbot` → ដាក់ឈ្មោះ → ដាក់ username បញ្ចប់ដោយ `bot`
3. ចម្លង **token** (`123456789:AA...`) → ដាក់ក្នុង `.env` ជា `BOT_TOKEN`
4. **បើក Business Mode**៖ ផ្ញើ `/mybots` → ជ្រើស bot របស់អ្នក →
   **Bot Settings** → **Business Mode** → **Turn On**
   - បើមិនឃើញម៉ឺនុយនេះ សូមធ្វើបច្ចុប្បន្នភាព app Telegram រួចព្យាយាមម្តងទៀត។
     ការភ្ជាប់តាម Settings → Telegram Business → Chatbots ក៏ដំណើរការដែរ។
5. យក **user id** របស់អ្នក៖ ផ្ញើ `/start` ទៅ bot របស់អ្នក រួចផ្ញើ `/id`
   → ចម្លងលេខ id → ដាក់ក្នុង `.env` ជា `OWNER_ID`

## ជំហាន ៣ — ដំឡើងលើ Termux (Android)

```bash
pkg update && pkg upgrade -y
pkg install -y python clang rust binutils openssl libffi git

mkdir -p ~/tg-business-bot && cd ~/tg-business-bot
# ចម្ល COPY ឯកសារទាំងអស់ពី telegram-business-bot/ មកទីនេះ

python -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
cp .env.example .env
nano .env
```

> 💡 បើ `pydantic-core` បរាជ័យ (ត្រូវការ Rust) សូមប្រាកដថា
> `pkg install rust binutils` បានដំឡើងរួច រួចរត់ `pip install -r requirements.txt` ម្តងទៀត។
>
> ⚠️ **សំខាន់៖** `requirements.txt` កំណត់ `aiogram>=3.20,<3.33` ព្រោះ
> aiogram 3.33 ឡើងទៅមានបញ្ហា `TypeError: unhashable type: 'FailFast'`
> លើ Python 3.11 (រួមទាំង Termux)។ បើអ្នកប្រើ Python 3.12+ ក៏អាចប្រើបានដែរ
> ជាមួយ `<3.33`។

បញ្ចូលក្នុង `.env`៖

```dotenv
BOT_TOKEN=123456789:AA...
OWNER_ID=123456789
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
OWNER_ID=123456789   # ចាំបាច់! bot បដិសេធរាល់ connection ដែលមិនមែនអ្នក
# ផ្អាកឆ្លើយ N នាទី ពេលអ្នកឆ្លើយដោយខ្លួនឯង (0 = បិទ, default)
MANUAL_PAUSE_MINUTES=0
```

រត់ bot៖

```bash
termux-wake-lock
python main.py
```

## ជំហាន ៤ — ភ្ជាប់ bot ក្នុង Telegram (Chat Automation)

1. បើក Telegram → **Settings** → **Telegram Business** (ឬ **Chat Automation**)
2. ចូល **Chatbots** → **Add a bot** → ស្វែងរក bot របស់អ្នក → ជ្រើសវា
3. អនុញ្ញាតិសិទ្ធិ៖ ត្រូវបើក **Reply to messages** (`can_reply`) និង **Read messages**
4. ជ្រើសជម្រើស **which chats** (ឧ. លុបចោល chats ជាមួយ contacts របស់អ្នក)
5. ក្នុង bot chat នឹងមានសារ៖ `Telegram Business connected. enabled: True can_reply: True`

## ជំហាន ៥ — សាកល្បង

1. ឱ្យមិត្តភក្តិម្នាក់ផ្ញើសារមក account របស់អ្នក (ឬប្រើគណនីមួយទៀត)
2. bot នឹងឆ្លើយជំនួសអ្នកដោយស្វ័យប្រវត្តិ ក្នុងភាសារបស់គេ
3. សរសេរដោយខ្លួនឯងក្នុង chat នោះ → bot ផ្អាកឆ្លើយក្នុង chat នោះ បើ `MANUAL_PAUSE_MINUTES` > 0
   (default `0` = មិនផ្អាកស្វ័យប្រវត្តិ)។ បើចង់ផ្អាក សូមកំណត់ `MANUAL_PAUSE_MINUTES=30`

## ជំហាន ៦ — Deploy ទៅ Render

1. បង្កើត repo ថ្មីលើ GitHub រួច push ឯកសារក្នុង `telegram-business-bot/`
2. Render.com → **New** → **Blueprint** → ជ្រើស repo (វាអាន `render.yaml`)
3. បញ្ចូល env vars ដែល `sync: false`៖ `BOT_TOKEN`, `OWNER_ID`, `OPENAI_API_KEY`
4. **Apply** → រង់ចាំ build → បើក Logs ឃើញ `health server listening on :10000`
5. **សំខាន់ (free tier)**៖ Render free web service **sleep ក្រោយ ១៥ នាទី**
   គ្មាន HTTP traffic។ ដើម្បីកុំឱ្យ sleep៖
   - ប្រើ **UptimeRobot / cron-job.org** ping `https://<your-app>.onrender.com/health`
     រៀងរាល់ **៥ នាទី** (ឥតគិតថ្លៃ)
   - ឬប្រើ **Background Worker** (plan `starter`) — មិនចាំបាច់ ping
6. **SQLite និង persistence** — Render **free instance មិនមាន disk ទេ**
   (filesystem បាត់រាល់ deploy) ដូច្នេះប្រវត្តិសន្ទនា, pause និង state
   នឹងបាត់ទៅវិញ។ `render.yaml` បានកំណត់ **plan: starter + disk 1GB
   មោះទៅ `/var/data`** ដើម្បីរក្សាទិន្នន័យ។ បើអ្នកប្រើ free tier សូមដឹងថា
   ទិន្នន័យនឹងបាត់ពេល redeploy (bot នៅដំណើរការធម្មតា គ្រាន់តែចាប់ផ្តើម
   ប្រវត្តិថ្មី)។ `DB_PATH` ត្រូវជាផ្លូវក្នុង disk នោះ។

## ជំហាន ៧ — ពាក្យបញ្ជា (ក្នុង chat ជាមួយ bot)

| ពាក្យបញ្ជា | អត្ថន័យ |
| --- | --- |
| `/status` | បង្ហាញ connection, prompt, enabled, recent chats |
| `/on` / `/off` | បើក / បិទការឆ្លើយស្វ័យប្រវត្តិ |
| `/prompt <text>` | កំណត់ស្ទីលឆ្លើយ (ឧ. "តបសុភាព ខ្លីៗ ជាភាសាខ្មែរ") |
| `/prompt reset` | ត្រឡប់ទៅ prompt ដើម |
| `/pause <chat_id> [នាទី]` | ផ្អាក bot ក្នុង chat នោះ (default `PAUSE_MINUTES` = 30 នាទី) |
| `/resume <chat_id>` | បន្តឆ្លើយវិញ |
| `/clear <chat_id>` | លុបប្រវត្តិសន្ទនារបស់ chat នោះ |
| `/id` | បង្ហាញ Telegram user id របស់អ្នក |

---

## ចំណុចបច្ចេកទេស

- `allowed_updates` មាន `business_connection`, `business_message`,
  `edited_business_message`, `deleted_business_messages`
- ឆ្លើយដោយ **`business_connection_id`** (ទាំង `sendMessage` និង `sendChatAction`)
- ពិនិត្យ `is_enabled` និង `rights.can_reply`
- មិនឆ្លើយសាររបស់ខ្លួនឯង (`sender_business_bot` + `was_sent`) និងមិនឆ្លើយ bot ផ្សេង
  (`from_user.is_bot`)
- ពិនិត្យ ២៤ ម៉ោង (`WINDOW_HOURS`, `message.date`, `last_incoming`)
- ឆ្លើយតាមភាសាអ្នកផ្ញើ (រកអក្សរខ្មែរ U+1780–U+17FF → hint ទៅ model)
- ប្រវត្តិសន្ទនាខ្លីៗ ក្នុង SQLite ក្នុងមួយ chat
- អ្នកឆ្លើយដោយខ្លួនឯង → pause ស្វ័យប្រវត្តិ បើ `MANUAL_PAUSE_MINUTES` > 0 (default `0` = បិទ)
- **OWNER_ID ចាំបាច់** — connection ពីអ្នកផ្សេង (`conn.user.id != OWNER_ID`) ត្រូវ
  បដិសេធ មិនរក្សាទុក ហើយ bot មិនប្រើ OpenAI key របស់អ្នកឱ្យគេទេ។ បើមិនដាក់
  `OWNER_ID` bot មិនចាប់ផ្តើមទេ (មិនមាន "owner ដោយស្វ័យប្រវត្តិ")
- រាល់ `business_message` ដែលបាន skip ត្រូវ log ជាមួយ `reason=...`
- Rate limit (៦/នាទី ក្នុងមួយ chat) + ចាប់ `TelegramRetryAfter` /
  `TelegramBadRequest` / កំហុស AI
