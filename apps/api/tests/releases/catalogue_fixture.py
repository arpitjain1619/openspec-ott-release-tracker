"""A small, fixed catalogue for query tests. Ids follow list order (1-based)."""

import sqlite3
from dataclasses import replace
from datetime import date

from ott_api.releases.release_constants import Genre, Platform, ReleaseType
from ott_api.releases.release_criteria import ReleaseCriteria, ReleaseListRequest, SortOption
from ott_api.releases.release_entity import NewRelease
from ott_api.releases.releases_repository import ReleasesRepository
from tests.support import create_migrated_memory_database

TODAY = date(2026, 12, 9)
WINDOW_END = date(2027, 12, 9)


def new_release(
    title: str,
    release_date: date,
    platform: Platform,
    release_type: ReleaseType = "movie",
    genres: tuple[Genre, ...] = ("Drama",),
) -> NewRelease:
    return NewRelease(
        title=title,
        description=f"Description of {title}.",
        release_date=release_date,
        poster_url=f"https://images.example/{len(title)}.jpg",
        genres=genres,
        type=release_type,
        platform=platform,
    )


CATALOGUE = (
    new_release("Monsoon Letters", date(2027, 1, 10), "netflix", genres=("Romance", "Drama")),
    new_release("Iron Monsoon", date(2027, 1, 10), "sonyliv", genres=("Action",)),
    new_release("Blue Line", date(2027, 2, 1), "jiohotstar", "show", ("Thriller", "Crime")),
    new_release("50% Off", date(2027, 3, 1), "netflix", "documentary", ("Reality",)),
    new_release("Under_score", date(2027, 4, 1), "sonyliv", "show", ("Drama",)),
    new_release("apple orchard", date(2027, 5, 1), "jiohotstar", genres=("Family",)),
    new_release("Past Film", date(2026, 12, 8), "netflix"),
    new_release("Future Film", date(2027, 12, 10), "netflix"),
)


def create_catalogue_database() -> sqlite3.Connection:
    connection = create_migrated_memory_database()
    ReleasesRepository(connection).replace_all(CATALOGUE)
    return connection


DEFAULT_REQUEST = ReleaseListRequest(
    platforms=(),
    types=(),
    genres=(),
    search=None,
    ids=(),
    sort="releaseDate",
    page=1,
    page_size=20,
)


def criteria(
    request: ReleaseListRequest = DEFAULT_REQUEST, sort: SortOption | None = None
) -> ReleaseCriteria:
    if sort is not None:
        request = replace(request, sort=sort)
    return ReleaseCriteria(request=request, window_start=TODAY, window_end=WINDOW_END)
