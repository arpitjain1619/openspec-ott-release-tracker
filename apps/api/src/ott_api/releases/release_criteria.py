"""The contract between the query service and the query repository."""

from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date
from typing import Final, Literal, get_args

from ott_api.releases.release_constants import Genre, Platform, ReleaseType

SortOption = Literal["releaseDate", "-releaseDate", "title", "-title"]

SORT_OPTIONS: Final[tuple[SortOption, ...]] = get_args(SortOption)
DEFAULT_SORT: Final[SortOption] = "releaseDate"

# Fixed clauses only: user input selects a key, never text that reaches SQL.
# Every clause ends with the id tiebreaker so paging is stable (FR-7).
ORDER_BY_CLAUSES: Final[Mapping[SortOption, str]] = {
    "releaseDate": "r.release_date ASC, r.id ASC",
    "-releaseDate": "r.release_date DESC, r.id ASC",
    "title": "r.title COLLATE NOCASE ASC, r.id ASC",
    "-title": "r.title COLLATE NOCASE DESC, r.id ASC",
}


@dataclass(frozen=True)
class ReleaseListRequest:
    """What a caller asks for, before the rolling window is applied."""

    platforms: tuple[Platform, ...]
    types: tuple[ReleaseType, ...]
    genres: tuple[Genre, ...]
    search: str | None
    ids: tuple[int, ...]
    sort: SortOption
    page: int
    page_size: int


@dataclass(frozen=True)
class ReleaseCriteria:
    """A list request bound to a concrete date window."""

    request: ReleaseListRequest
    window_start: date
    window_end: date
