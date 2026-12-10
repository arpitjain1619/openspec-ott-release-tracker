"""SQLite persistence for the releases catalogue."""

import sqlite3
from collections.abc import Sequence

from ott_api.common.exceptions import DomainError
from ott_api.releases.release_entity import NewRelease

INSERT_RELEASE_SQL = """
INSERT INTO releases (title, description, release_date, poster_url, type, platform)
VALUES (?, ?, ?, ?, ?, ?)
"""
INSERT_GENRE_SQL = "INSERT INTO release_genres (release_id, genre) VALUES (?, ?)"


class CatalogueWriteError(DomainError):
    """The catalogue could not be written; the previous contents are kept."""


class ReleasesRepository:
    def __init__(self, connection: sqlite3.Connection) -> None:
        self._connection = connection

    def replace_all(self, releases: Sequence[NewRelease]) -> None:
        """Swaps the whole catalogue in one transaction so a failure leaves it untouched."""
        try:
            with self._connection:
                self._connection.execute("DELETE FROM releases")
                for release in releases:
                    self._insert(release)
        except sqlite3.Error as error:
            raise CatalogueWriteError(f"could not write the catalogue: {error}") from error

    def _insert(self, release: NewRelease) -> None:
        cursor = self._connection.execute(
            INSERT_RELEASE_SQL,
            (
                release.title,
                release.description,
                release.release_date.isoformat(),
                release.poster_url,
                release.type,
                release.platform,
            ),
        )
        release_id = cursor.lastrowid
        self._connection.executemany(
            INSERT_GENRE_SQL, [(release_id, genre) for genre in release.genres]
        )
