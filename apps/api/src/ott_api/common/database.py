"""SQLite connection creation. Only repositories and migrations use these connections."""

import sqlite3
from pathlib import Path


def configure_connection(connection: sqlite3.Connection) -> sqlite3.Connection:
    connection.execute("PRAGMA foreign_keys = ON")
    connection.row_factory = sqlite3.Row
    return connection


def open_connection(database_path: str, *, is_create_allowed: bool = False) -> sqlite3.Connection:
    """Opens the database file. Without is_create_allowed a missing file is an error,
    so a misconfigured path fails loudly instead of creating an empty database."""
    path = Path(database_path).resolve()
    if is_create_allowed:
        path.parent.mkdir(parents=True, exist_ok=True)
    mode = "rwc" if is_create_allowed else "rw"
    connection = sqlite3.connect(f"{path.as_uri()}?mode={mode}", uri=True, check_same_thread=False)
    return configure_connection(connection)
