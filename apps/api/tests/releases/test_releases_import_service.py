import sqlite3
from datetime import date

import pytest

from ott_api.releases.releases_import_service import ImportRejectedError, ReleasesImportService
from ott_api.releases.releases_repository import ReleasesRepository
from tests.releases.release_rows import row_without, valid_row
from tests.support import FixedClock, create_migrated_memory_database

TODAY = date(2026, 12, 9)


@pytest.fixture
def connection() -> sqlite3.Connection:
    return create_migrated_memory_database()


@pytest.fixture
def service(connection: sqlite3.Connection) -> ReleasesImportService:
    return ReleasesImportService(ReleasesRepository(connection), FixedClock(TODAY))


def stored_titles(connection: sqlite3.Connection) -> list[str]:
    rows = connection.execute("SELECT title FROM releases ORDER BY id").fetchall()
    return [row[0] for row in rows]


def test_imports_valid_rows(service: ReleasesImportService, connection: sqlite3.Connection) -> None:
    rows = [valid_row(title=f"Film {number}") for number in range(3)]

    result = service.import_releases(rows)

    assert result.imported_count == 3
    assert stored_titles(connection) == ["Film 0", "Film 1", "Film 2"]


def test_imports_nothing_from_empty_list(service: ReleasesImportService) -> None:
    assert service.import_releases([]).imported_count == 0


def test_stores_2027_01_23_for_offset_45_on_2026_12_09(
    service: ReleasesImportService, connection: sqlite3.Connection
) -> None:
    service.import_releases([row_without("releaseDate", releaseOffsetDays=45)])

    stored = connection.execute("SELECT release_date FROM releases").fetchone()[0]
    assert stored == "2027-01-23"


def test_stores_genres(service: ReleasesImportService, connection: sqlite3.Connection) -> None:
    service.import_releases([valid_row(genres=["Drama", "Thriller"])])

    rows = connection.execute("SELECT genre FROM release_genres ORDER BY genre").fetchall()
    assert [row[0] for row in rows] == ["Drama", "Thriller"]


def test_rejects_whole_file_when_one_row_is_invalid(
    service: ReleasesImportService, connection: sqlite3.Connection
) -> None:
    rows = [valid_row(title=f"Film {number}") for number in range(4)]
    rows.append(valid_row(title="Bad", platform="primevideo"))

    with pytest.raises(ImportRejectedError) as error:
        service.import_releases(rows)

    assert [row_error.index for row_error in error.value.row_errors] == [4]
    assert "primevideo" in error.value.row_errors[0].messages[0]
    assert stored_titles(connection) == []


def test_reports_every_invalid_row(service: ReleasesImportService) -> None:
    rows = [row_without("title"), valid_row(), valid_row(title="Other", genres=["Cooking"])]

    with pytest.raises(ImportRejectedError) as error:
        service.import_releases(rows)

    assert [row_error.index for row_error in error.value.row_errors] == [0, 2]
    assert "Cooking" in error.value.row_errors[1].messages[0]


def test_rejects_exact_duplicate(service: ReleasesImportService) -> None:
    with pytest.raises(ImportRejectedError) as error:
        service.import_releases([valid_row(), valid_row()])

    row_error = error.value.row_errors[0]
    assert row_error.index == 1
    assert "duplicate of release at index 0" in row_error.messages[0]


def test_rejects_duplicate_after_resolving_offset(service: ReleasesImportService) -> None:
    rows = [valid_row(releaseDate="2026-12-19"), row_without("releaseDate", releaseOffsetDays=10)]

    with pytest.raises(ImportRejectedError):
        service.import_releases(rows)


def test_keeps_same_title_on_two_platforms(
    service: ReleasesImportService, connection: sqlite3.Connection
) -> None:
    service.import_releases([valid_row(platform="netflix"), valid_row(platform="sonyliv")])

    assert stored_titles(connection) == ["Example Film", "Example Film"]
