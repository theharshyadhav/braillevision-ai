"""
BrailleVision AI - SQLite Database Layer
Stores scan history, user progress, and analytics
"""

import sqlite3
import datetime
from pathlib import Path

DB_PATH = "braillevision.db"


def init_db():
    """Create tables if they don't exist"""
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()

    c.execute("""
        CREATE TABLE IF NOT EXISTS scans (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT,
            recognized_text TEXT,
            confidence REAL,
            cell_count INTEGER,
            language TEXT DEFAULT 'en',
            created_at TEXT DEFAULT (datetime('now'))
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS progress (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            category TEXT,
            item TEXT,
            correct INTEGER DEFAULT 0,
            attempts INTEGER DEFAULT 0,
            last_practiced TEXT
        )
    """)

    conn.commit()
    conn.close()
    print("✅ Database initialized")


def save_scan(filename: str, recognized_text: str, confidence: float,
              cell_count: int, language: str = "en") -> int:
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute(
        "INSERT INTO scans (filename, recognized_text, confidence, cell_count, language) VALUES (?,?,?,?,?)",
        (filename, recognized_text, confidence, cell_count, language)
    )
    conn.commit()
    scan_id = c.lastrowid
    conn.close()
    return scan_id


def get_history(limit: int = 50) -> list:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    c.execute("SELECT * FROM scans ORDER BY created_at DESC LIMIT ?", (limit,))
    rows = [dict(r) for r in c.fetchall()]
    conn.close()
    return rows


def delete_scan(scan_id: int):
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("DELETE FROM scans WHERE id = ?", (scan_id,))
    conn.commit()
    conn.close()
