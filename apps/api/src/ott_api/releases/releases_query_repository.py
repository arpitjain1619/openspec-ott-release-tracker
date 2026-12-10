"""Read-side SQLite access for the releases catalogue."""

import sqlite3
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from typing import Final

from ott_api.releases.release_constants import Genre, is_genre, is_platform, is_release_type
from ott_api.releases.release_criteria import ORDER_BY_CLAUSES, ReleaseCriteria
from ott_api.releases.release_entity import Release

LIKE_ESCAPE: Final = "\\"
RELEASE_COLUMNS: Final = (
    "r.id, r.title, r.description, r.release_date, r.poster_url, r.type, r.platform"
)

SqlParameter = str | int


@dataclass(frozen=True)
class ReleasePage:
    releases: tuple[Release, ...]
    total: int


@dataclass(frozen=True)
class WhereClause:
    sql: str
    parameters: tuple[SqlParameter, ...]


def placeholders(count: int) -> str:
    """Builds '?, ?, ?' for an IN list; values are always bound, never inlined."""
    return ", ".join("?" for _ in range(count))


def escape_like(text: str) -> str:
    """Makes %, _ and the escape character match literally in a LIKE pattern."""
    for special in (LIKE_ESCAPE, "%", "_"):
        text = text.replace(special, LIKE_ESCAPE + special)
    return text


def build_where(criteria: ReleaseCriteria) -> WhereClause:
    request = criteria.request
    clauses = ["r.release_date BETWEEN ? AND ?"]
    parameters: list[SqlParameter] = [
        criteria.window_start.isoformat(),
        criteria.window_end.isoformat(),
    ]
    if request.platforms:
        clauses.append(f"r.platform IN ({placeholders(len(request.platforms))})")
        parameters.extend(request.platforms)
    if request.types:
        clauses.append(f"r.type IN ({placeholders(len(request.types))})")
        parameters.extend(request.types)
    if request.genres:
        clauses.append(
            "EXISTS (SELECT 1 FROM release_genres g WHERE g.release_id = r.id "  # noqa: S608 - placeholders only
            f"AND g.genre IN ({placeholders(len(request.genres))}))"
        )
        parameters.extend(request.genres)
    if request.ids:
        clauses.append(f"r.id IN ({placeholders(len(request.ids))})")
        parameters.extend(request.ids)
    if request.search is not None:
        clauses.append(f"r.title LIKE ? ESCAPE '{LIKE_ESCAPE}'")
        parameters.append(f"%{escape_like(request.search)}%")
    return WhereClause(" AND ".join(clauses), tuple(parameters))


def parse_genres(values: Sequence[str]) -> tuple[Genre, ...]:
    genres = tuple(value for value in values if is_genre(value))
    if len(genres) != len(values):
        raise ValueError(f"unknown genre stored in database: {values}")
    return genres


def to_release(row: sqlite3.Row, genres: Sequence[str]) -> Release:
    release_type, platform = str(row["type"]), str(row["platform"])
    if not is_release_type(release_type) or not is_platform(platform):
        raise ValueError(f"unknown type or platform stored for release {row['id']}")
    return Release(
        id=int(row["id"]),
        title=str(row["title"]),
        description=str(row["description"]),
        release_date=date.fromisoformat(str(row["release_date"])),
        poster_url=None if row["poster_url"] is None else str(row["poster_url"]),
        genres=parse_genres(genres),
        type=release_type,
        platform=platform,
    )


class ReleasesQueryRepository:
    def __init__(self, connection: sqlite3.Connection) -> None:
        self._connection = connection

    def find_page(self, criteria: ReleaseCriteria) -> ReleasePage:
        where = build_where(criteria)
        total = self._count(where)
        request = criteria.request
        offset = (request.page - 1) * request.page_size
        # The SQL text is assembled only from fixed fragments and the whitelisted
        # ORDER BY mapping; every value is a bound parameter.
        sql = (
            f"SELECT {RELEASE_COLUMNS} FROM releases r WHERE {where.sql} "  # noqa: S608
            f"ORDER BY {ORDER_BY_CLAUSES[request.sort]} LIMIT ? OFFSET ?"
        )
        rows = self._connection.execute(sql, (*where.parameters, request.page_size, offset))
        return ReleasePage(self._with_genres(rows.fetchall()), total)

    def find_by_id(self, release_id: int) -> Release | None:
        sql = f"SELECT {RELEASE_COLUMNS} FROM releases r WHERE r.id = ?"  # noqa: S608
        row = self._connection.execute(sql, (release_id,)).fetchone()
        if row is None:
            return None
        return self._with_genres([row])[0]

    def _count(self, where: WhereClause) -> int:
        sql = f"SELECT COUNT(*) FROM releases r WHERE {where.sql}"  # noqa: S608
        return int(self._connection.execute(sql, where.parameters).fetchone()[0])

    def _with_genres(self, rows: Sequence[sqlite3.Row]) -> tuple[Release, ...]:
        if not rows:
            return ()
        release_ids = [int(row["id"]) for row in rows]
        sql = (
            "SELECT release_id, genre FROM release_genres "  # noqa: S608
            f"WHERE release_id IN ({placeholders(len(release_ids))}) ORDER BY genre"
        )
        genres_by_id: dict[int, list[str]] = {release_id: [] for release_id in release_ids}
        for genre_row in self._connection.execute(sql, release_ids):
            genres_by_id[int(genre_row["release_id"])].append(str(genre_row["genre"]))
        return tuple(to_release(row, genres_by_id[int(row["id"])]) for row in rows)
