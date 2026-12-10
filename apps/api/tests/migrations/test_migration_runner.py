import sqlite3
from pathlib import Path

import pytest

from ott_api.common.database import configure_connection
from ott_api.migrations.migrate_cli import EXIT_SUCCESS, run_migrations
from ott_api.migrations.migration_runner import apply_migrations


def memory_connection() -> sqlite3.Connection:
    return configure_connection(sqlite3.connect(":memory:"))


def test_applies_0001_once() -> None:
    connection = memory_connection()

    applied = apply_migrations(connection)

    assert applied == ["0001_create_releases"]
    versions = connection.execute("SELECT version FROM schema_migrations").fetchall()
    assert [row[0] for row in versions] == ["0001_create_releases"]


def test_skips_already_applied_migrations() -> None:
    connection = memory_connection()
    apply_migrations(connection)

    applied_again = apply_migrations(connection)

    assert applied_again == []


def test_creates_indexes_for_window_platform_and_genre_queries() -> None:
    connection = memory_connection()

    apply_migrations(connection)

    rows = connection.execute("SELECT name FROM sqlite_master WHERE type = 'index'").fetchall()
    index_names = {row[0] for row in rows}
    assert {
        "idx_releases_date_id",
        "idx_releases_platform_date",
        "idx_release_genres_genre",
    } <= index_names


def test_applies_files_in_numeric_order(tmp_path: Path) -> None:
    (tmp_path / "0002_second.sql").write_text("CREATE TABLE second (id INTEGER);")
    (tmp_path / "0001_first.sql").write_text("CREATE TABLE first (id INTEGER);")
    connection = memory_connection()

    applied = apply_migrations(connection, tmp_path)

    assert applied == ["0001_first", "0002_second"]


def test_rolls_back_failed_migration(tmp_path: Path) -> None:
    (tmp_path / "0001_broken.sql").write_text("CREATE TABLE ok (id INTEGER); NOT VALID SQL;")
    connection = memory_connection()

    with pytest.raises(sqlite3.Error):
        apply_migrations(connection, tmp_path)

    tables = connection.execute("SELECT name FROM sqlite_master WHERE name = 'ok'").fetchall()
    assert tables == []
    assert connection.execute("SELECT COUNT(*) FROM schema_migrations").fetchone()[0] == 0


def test_cli_creates_database_file_and_migrates(tmp_path: Path) -> None:
    database_path = tmp_path / "data" / "ott.sqlite"

    exit_code = run_migrations(str(database_path))

    assert exit_code == EXIT_SUCCESS
    assert database_path.exists()
