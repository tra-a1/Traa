"""SQLite storage: connections, settings, history, pauses, sent/processed."""
from __future__ import annotations

import os
import sqlite3
import threading
import time


class Store:
    def __init__(self, path: str) -> None:
        self._lock = threading.Lock()
        directory = os.path.dirname(os.path.abspath(path))
        if directory:
            os.makedirs(directory, exist_ok=True)
        self._db = sqlite3.connect(path, check_same_thread=False)
        self._db.row_factory = sqlite3.Row
        self._db.execute("PRAGMA journal_mode=WAL")
        self._init()

    def _init(self) -> None:
        with self._lock:
            self._db.executescript(
                """
                CREATE TABLE IF NOT EXISTS connections (
                    connection_id TEXT PRIMARY KEY,
                    owner_id INTEGER NOT NULL,
                    user_chat_id INTEGER,
                    can_reply INTEGER NOT NULL DEFAULT 0,
                    is_enabled INTEGER NOT NULL DEFAULT 0,
                    updated_at INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT
                );
                CREATE TABLE IF NOT EXISTS history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    chat_id INTEGER NOT NULL,
                    role TEXT NOT NULL,
                    content TEXT NOT NULL,
                    ts INTEGER NOT NULL
                );
                CREATE INDEX IF NOT EXISTS history_chat ON history(chat_id, id);
                CREATE TABLE IF NOT EXISTS pauses (
                    chat_id INTEGER PRIMARY KEY,
                    until INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS sent (
                    message_id INTEGER PRIMARY KEY,
                    ts INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS processed (
                    chat_id INTEGER NOT NULL,
                    message_id INTEGER NOT NULL,
                    content_hash TEXT NOT NULL,
                    ts INTEGER NOT NULL,
                    PRIMARY KEY (chat_id, message_id)
                );
                """
            )
            self._db.commit()

    # ---------- connections ----------
    def save_connection(
        self,
        connection_id: str,
        owner_id: int,
        user_chat_id: int | None,
        can_reply: bool,
        is_enabled: bool,
    ) -> None:
        now = int(time.time())
        with self._lock:
            self._db.execute(
                "INSERT INTO connections(connection_id, owner_id, user_chat_id,"
                " can_reply, is_enabled, updated_at) VALUES(?,?,?,?,?,?) "
                "ON CONFLICT(connection_id) DO UPDATE SET "
                "owner_id=excluded.owner_id, user_chat_id=excluded.user_chat_id, "
                "can_reply=excluded.can_reply, is_enabled=excluded.is_enabled, "
                "updated_at=excluded.updated_at",
                (
                    connection_id,
                    int(owner_id),
                    user_chat_id,
                    int(bool(can_reply)),
                    int(bool(is_enabled)),
                    now,
                ),
            )
            if owner_id:
                self._db.execute(
                    "INSERT INTO settings(key, value) VALUES('owner_id', ?) "
                    "ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                    (str(int(owner_id)),),
                )
            self._db.commit()

    def forget_connection(self, connection_id: str) -> None:
        """Drop a refused connection so it can never be used later."""
        with self._lock:
            self._db.execute(
                "DELETE FROM connections WHERE connection_id = ?",
                (connection_id,),
            )
            self._db.commit()

    def get_connection(self, connection_id: str):
        with self._lock:
            row = self._db.execute(
                "SELECT * FROM connections WHERE connection_id = ?",
                (connection_id,),
            ).fetchone()
        return dict(row) if row else None

    def connections(self):
        with self._lock:
            rows = self._db.execute(
                "SELECT * FROM connections ORDER BY updated_at DESC"
            ).fetchall()
        return [dict(r) for r in rows]

    # ---------- settings ----------
    def get_setting(self, key: str, default=None):
        with self._lock:
            row = self._db.execute(
                "SELECT value FROM settings WHERE key = ?", (key,)
            ).fetchone()
        return row["value"] if row else default

    def set_setting(self, key: str, value: str) -> None:
        with self._lock:
            self._db.execute(
                "INSERT INTO settings(key, value) VALUES(?, ?) "
                "ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                (key, value),
            )
            self._db.commit()

    # ---------- history ----------
    def add_history(self, chat_id: int, role: str, content: str) -> None:
        with self._lock:
            self._db.execute(
                "INSERT INTO history(chat_id, role, content, ts) VALUES(?,?,?,?)",
                (int(chat_id), role, content, int(time.time())),
            )
            self._db.commit()

    def get_history(self, chat_id: int, limit: int = 16):
        with self._lock:
            rows = self._db.execute(
                "SELECT role, content FROM history WHERE chat_id = ? "
                "ORDER BY id DESC LIMIT ?",
                (int(chat_id), int(limit)),
            ).fetchall()
        return [{"role": r["role"], "content": r["content"]} for r in reversed(rows)]

    def clear_history(self, chat_id: int) -> None:
        with self._lock:
            self._db.execute(
                "DELETE FROM history WHERE chat_id = ?", (int(chat_id),)
            )
            self._db.commit()

    def prune_history(self, chat_id: int, keep: int = 48) -> None:
        with self._lock:
            self._db.execute(
                "DELETE FROM history WHERE chat_id = ? AND id NOT IN ("
                "SELECT id FROM history WHERE chat_id = ? ORDER BY id DESC LIMIT ?)",
                (int(chat_id), int(chat_id), int(keep)),
            )
            self._db.commit()

    def recent_chats(self, limit: int = 8):
        with self._lock:
            rows = self._db.execute(
                "SELECT chat_id, MAX(ts) AS ts FROM history GROUP BY chat_id "
                "ORDER BY ts DESC LIMIT ?",
                (int(limit),),
            ).fetchall()
        return [dict(r) for r in rows]

    # ---------- pauses ----------
    def pause(self, chat_id: int, seconds: int) -> int:
        until = int(time.time()) + int(seconds)
        with self._lock:
            self._db.execute(
                "INSERT INTO pauses(chat_id, until) VALUES(?, ?) "
                "ON CONFLICT(chat_id) DO UPDATE SET until=excluded.until",
                (int(chat_id), until),
            )
            self._db.commit()
        return until

    def is_paused(self, chat_id: int) -> bool:
        now = int(time.time())
        with self._lock:
            row = self._db.execute(
                "SELECT until FROM pauses WHERE chat_id = ?", (int(chat_id),)
            ).fetchone()
            if row and int(row["until"]) <= now:
                self._db.execute(
                    "DELETE FROM pauses WHERE chat_id = ?", (int(chat_id),)
                )
                self._db.commit()
                return False
        return row is not None

    def resume(self, chat_id: int) -> None:
        with self._lock:
            self._db.execute(
                "DELETE FROM pauses WHERE chat_id = ?", (int(chat_id),)
            )
            self._db.commit()

    # ---------- dedupe / own messages ----------
    def remember_sent(self, message_id: int) -> None:
        with self._lock:
            self._db.execute(
                "INSERT OR REPLACE INTO sent(message_id, ts) VALUES(?, ?)",
                (int(message_id), int(time.time())),
            )
            self._db.commit()

    def was_sent(self, message_id: int) -> bool:
        with self._lock:
            row = self._db.execute(
                "SELECT 1 FROM sent WHERE message_id = ?", (int(message_id),)
            ).fetchone()
        return row is not None

    def mark_processed(self, chat_id: int, message_id: int, digest: str) -> bool:
        """True = new/changed content, False = already answered."""
        with self._lock:
            row = self._db.execute(
                "SELECT content_hash FROM processed WHERE chat_id = ? AND message_id = ?",
                (int(chat_id), int(message_id)),
            ).fetchone()
            if row and row["content_hash"] == digest:
                return False
            self._db.execute(
                "INSERT INTO processed(chat_id, message_id, content_hash, ts) "
                "VALUES(?,?,?,?) ON CONFLICT(chat_id, message_id) DO UPDATE SET "
                "content_hash=excluded.content_hash, ts=excluded.ts",
                (int(chat_id), int(message_id), digest, int(time.time())),
            )
            self._db.commit()
        return True

    def prune(self, days: int = 7) -> None:
        cutoff = int(time.time()) - days * 86400
        with self._lock:
            self._db.execute("DELETE FROM sent WHERE ts < ?", (cutoff,))
            self._db.execute("DELETE FROM processed WHERE ts < ?", (cutoff,))
            self._db.commit()
