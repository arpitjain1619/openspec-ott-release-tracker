import json
import sqlite3
from datetime import date
from pathlib import Path

import pytest

from ott_api.migrations.migrate_cli import run_migrations
from ott_api.releases.releases_import_cli import EXIT_FAILURE, EXIT_SUCCESS, main, run_import
from tests.releases.release_rows import valid_row
from tests.support import FixedClock

CLOCK = FixedClock(date(2026, 12, 9))


@pytest.fixture
def migrated_database(tmp_path: Path) -> str:
    database_path = str(tmp_path / "ott.sqlite")
    run_migrations(database_path)
    return database_path


def write_json(path: Path, content: object) -> Path:
    path.write_text(json.dumps(content), encoding="utf-8")
    return path


def count_releases(database_path: str) -> int:
    with sqlite3.connect(database_path) as connection:
        return int(connection.execute("SELECT COUNT(*) FROM releases").fetchone()[0])


def test_imports_valid_file(tmp_path: Path, migrated_database: str) -> None:
    rows = [valid_row(title=f"Film {number}") for number in range(3)]
    file_path = write_json(tmp_path / "releases.json", rows)

    exit_code = run_import(file_path, migrated_database, CLOCK)

    assert exit_code == EXIT_SUCCESS
    assert count_releases(migrated_database) == 3


def test_imports_empty_array(tmp_path: Path, migrated_database: str) -> None:
    file_path = write_json(tmp_path / "releases.json", [])

    assert run_import(file_path, migrated_database, CLOCK) == EXIT_SUCCESS
    assert count_releases(migrated_database) == 0


def test_fails_for_missing_file(tmp_path: Path, migrated_database: str) -> None:
    exit_code = run_import(tmp_path / "absent.json", migrated_database, CLOCK)

    assert exit_code == EXIT_FAILURE


@pytest.mark.parametrize("content", ["{not json", '{"title": "not an array"}'])
def test_fails_for_invalid_json_and_keeps_catalogue(
    tmp_path: Path, migrated_database: str, content: str
) -> None:
    run_import(write_json(tmp_path / "good.json", [valid_row()]), migrated_database, CLOCK)
    bad_file = tmp_path / "bad.json"
    bad_file.write_text(content, encoding="utf-8")

    exit_code = run_import(bad_file, migrated_database, CLOCK)

    assert exit_code == EXIT_FAILURE
    assert count_releases(migrated_database) == 1


def test_fails_when_a_row_is_invalid(tmp_path: Path, migrated_database: str) -> None:
    file_path = write_json(tmp_path / "releases.json", [valid_row(platform="primevideo")])

    assert run_import(file_path, migrated_database, CLOCK) == EXIT_FAILURE
    assert count_releases(migrated_database) == 0


def test_fails_when_database_is_not_migrated(tmp_path: Path) -> None:
    empty_database = tmp_path / "empty.sqlite"
    sqlite3.connect(empty_database).close()
    file_path = write_json(tmp_path / "releases.json", [valid_row()])

    assert run_import(file_path, str(empty_database), CLOCK) == EXIT_FAILURE


def test_main_reads_database_path_from_environment(
    tmp_path: Path, migrated_database: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("OTT_DATABASE_PATH", migrated_database)
    file_path = write_json(tmp_path / "releases.json", [])

    assert main([str(file_path)]) == EXIT_SUCCESS
