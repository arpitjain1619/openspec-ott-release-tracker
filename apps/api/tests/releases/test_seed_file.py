import json
import sqlite3
from datetime import date, timedelta
from pathlib import Path

from ott_api.releases.release_constants import PLATFORMS, RELEASE_TYPES
from ott_api.releases.releases_import_service import ReleasesImportService
from ott_api.releases.releases_repository import ReleasesRepository
from tests.support import FixedClock, create_migrated_memory_database

SEED_FILE = Path(__file__).resolve().parents[4] / "seed" / "releases.json"
TODAY = date(2026, 12, 9)
WINDOW_END = TODAY + timedelta(days=365)


def import_seed() -> sqlite3.Connection:
    connection = create_migrated_memory_database()
    service = ReleasesImportService(ReleasesRepository(connection), FixedClock(TODAY))
    service.import_releases(json.loads(SEED_FILE.read_text(encoding="utf-8")))
    return connection


def test_seed_imports_with_every_platform_and_type() -> None:
    connection = import_seed()

    pairs = connection.execute("SELECT DISTINCT platform, type FROM releases").fetchall()
    assert {(row[0], row[1]) for row in pairs} == {
        (platform, release_type) for platform in PLATFORMS for release_type in RELEASE_TYPES
    }


def test_seed_dates_fall_inside_the_window_including_both_edges() -> None:
    connection = import_seed()

    rows = connection.execute("SELECT release_date FROM releases").fetchall()
    dates = {date.fromisoformat(row[0]) for row in rows}
    assert min(dates) == TODAY
    assert max(dates) == WINDOW_END


def test_seed_has_an_https_poster_on_every_row() -> None:
    connection = import_seed()

    rows = connection.execute("SELECT poster_url FROM releases").fetchall()
    assert all(str(row[0]).startswith("https://") for row in rows)


def test_seed_includes_titles_on_more_than_one_platform() -> None:
    connection = import_seed()

    multi_platform_titles = connection.execute(
        "SELECT COUNT(*) FROM (SELECT title FROM releases GROUP BY title HAVING COUNT(*) > 1)"
    ).fetchone()[0]
    assert multi_platform_titles > 0
