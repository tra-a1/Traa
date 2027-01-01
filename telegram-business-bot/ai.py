"""Minimal OpenAI-compatible chat completions client."""
from __future__ import annotations

import json

import aiohttp


def language_hint(text: str) -> str:
    """Tell the model which language the sender is using (Khmer or English)."""
    for ch in text:
        if "\u1780" <= ch <= "\u17ff":
            return "The sender writes Khmer. Reply in Khmer."
    return "The sender writes English. Reply in English."


async def chat(cfg, messages) -> str:
    url = cfg.openai_base_url.rstrip("/") + "/chat/completions"
    headers = {
        "Authorization": "Bearer " + cfg.openai_api_key,
        "Content-Type": "application/json",
    }
    payload = {
        "model": cfg.openai_model,
        "messages": messages,
        "temperature": cfg.temperature,
        "stream": False,
    }
    if cfg.max_tokens > 0:
        payload["max_tokens"] = cfg.max_tokens

    timeout = aiohttp.ClientTimeout(total=cfg.openai_timeout)
    async with aiohttp.ClientSession(timeout=timeout) as session:
        async with session.post(url, json=payload, headers=headers) as resp:
            raw = await resp.text()
            if resp.status >= 400:
                raise RuntimeError("AI HTTP %s: %s" % (resp.status, raw[:300]))
            data = json.loads(raw)

    choices = data.get("choices") or []
    if not choices:
        raise RuntimeError("AI returned no choices")
    message = choices[0].get("message") or {}
    text = (message.get("content") or "").strip()
    if not text:
        raise RuntimeError("AI returned an empty reply")
    return text
