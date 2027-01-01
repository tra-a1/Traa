"""Configuration from environment (.env)."""
from __future__ import annotations

import os
from dataclasses import dataclass


def _s(name: str, default: str = "") -> str:
    return (os.getenv(name) or default).strip()


def _i(name: str, default: int) -> int:
    try:
        return int(_s(name) or default)
    except ValueError:
        return default


def _f(name: str, default: float) -> float:
    try:
        return float(_s(name) or default)
    except ValueError:
        return default


@dataclass(frozen=True)
class Config:
    bot_token: str
    owner_id: int
    openai_base_url: str
    openai_api_key: str
    openai_model: str
    openai_timeout: int
    temperature: float
    max_tokens: int
    history_turns: int
    pause_minutes: int
    manual_pause_minutes: int
    rate_per_minute: int
    window_hours: int
    db_path: str
    port: int
    default_prompt: str


def load() -> Config:
    try:
        from dotenv import load_dotenv

        load_dotenv()
    except Exception:
        pass
    return Config(
        bot_token=_s("BOT_TOKEN"),
        owner_id=_i("OWNER_ID", 0),  # required: no owner = every connection refused
        openai_base_url=_s("OPENAI_BASE_URL", "https://api.openai.com/v1"),
        openai_api_key=_s("OPENAI_API_KEY"),
        openai_model=_s("OPENAI_MODEL", "gpt-4o-mini"),
        openai_timeout=_i("OPENAI_TIMEOUT", 45),
        temperature=_f("OPENAI_TEMPERATURE", 0.6),
        max_tokens=_i("MAX_TOKENS", 800),
        history_turns=_i("HISTORY_TURNS", 8),
        pause_minutes=_i("PAUSE_MINUTES", 30),
        manual_pause_minutes=_i("MANUAL_PAUSE_MINUTES", 0),
        rate_per_minute=_i("RATE_PER_MINUTE", 6),
        window_hours=_i("WINDOW_HOURS", 24),
        db_path=_s("DB_PATH", "bot.db"),
        port=_i("PORT", 0),
        default_prompt=_s(
            "DEFAULT_PROMPT",
            "You are my personal assistant answering my Telegram messages. "
            "Be polite, helpful and concise.",
        ),
    )
