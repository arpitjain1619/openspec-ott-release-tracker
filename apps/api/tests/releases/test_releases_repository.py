from datetime import date

import pytest

from ott_api.releases.release_entity import NewRelease
from ott_api.releases.releases_repository import CatalogueWriteError, ReleasesRepository
from tests.support import create_migrated_memory_database


def make_release(title: str) -> NewRelease:
    return NewRelease(
        title=title,
        description="A test release.",
        release_date=date(2027, 1, 1),
        poster_url=None,
        genres=("Drama",),
        type="movie",
        platform="netflix",
    )


def test_second_import_replaces_first() -> None:
    connection = create_migrated_memory_database()
    repository = ReleasesRepository(connection)
    repository.replace_all([make_release(f"Old {number}") for number in range(5)])

    repository.replace_all([make_release(f"New {number}") for number in range(3)])

    titles = [row[0] for row in connection.execute("SELECT title FROM releases").fetchall()]
    assert sorted(titles) == ["New 0", "New 1", "New 2"]
    orphan_genres = connection.execute(
        "SELECT COUNT(*) FROM release_genres WHERE release_id NOT IN (SELECT id FROM releases)"
    ).fetchone()[0]
    assert orphan_genres == 0


def test_failed_write_leaves_previous_catalogue_intact() -> None:
    connection = create_migrated_memory_database()
    repository = ReleasesRepository(connection)
    repository.replace_all([make_release("Kept")])

    with pytest.raises(CatalogueWriteError):
        # Same title, platform and date twice violates the unique key mid-write.
        repository.replace_all([make_release("Clash"), make_release("Clash")])

    titles = [row[0] for row in connection.execute("SELECT title FROM releases").fetchall()]
    assert titles == ["Kept"]
