"""Applies numbered SQL migration files in order, each exactly once."""

import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Final

MIGRATIONS_DIRECTORY: Final = Path(__file__).parent
MIGRATION_FILE_PATTERN: Final = "[0-9][0-9][0-9][0-9]_*.sql"

CREATE_HISTORY_TABLE_SQL: Final = """
CREATE TABLE IF NOT EXISTS schema_migrations (
    version TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL
)
"""


def list_migration_files(directory: Path = MIGRATIONS_DIRECTORY) -> list[Path]:
    return sorted(directory.glob(MIGRATION_FILE_PATTERN))


def read_applied_versions(connection: sqlite3.Connection) -> set[str]:
    connection.execute(CREATE_HISTORY_TABLE_SQL)
    rows = connection.execute("SELECT version FROM schema_migrations").fetchall()
    return {str(row[0]) for row in rows}


def apply_migration(connection: sqlite3.Connection, migration_file: Path) -> None:
    """Runs one migration and records it in the same transaction."""
    # The file content is a committed, trusted migration, never user input. The
    # leading BEGIN keeps executescript inside one transaction with the record below.
    script = "BEGIN;\n" + migration_file.read_text(encoding="utf-8")
    try:
        connection.executescript(script)
        connection.execute(
            "INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)",
            (migration_file.stem, datetime.now(timezone.utc).isoformat()),
        )
        connection.commit()
    except sqlite3.Error:
        connection.rollback()
        raise


def apply_migrations(
    connection: sqlite3.Connection, directory: Path = MIGRATIONS_DIRECTORY
) -> list[str]:
    """Returns the versions applied by this call, in order."""
    applied_versions = read_applied_versions(connection)
    connection.commit()
    newly_applied: list[str] = []
    for migration_file in list_migration_files(directory):
        if migration_file.stem in applied_versions:
            continue
        apply_migration(connection, migration_file)
        newly_applied.append(migration_file.stem)
    return newly_applied
