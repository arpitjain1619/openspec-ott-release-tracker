"""Domain entity for a release about to be stored."""

from dataclasses import dataclass
from datetime import date

from ott_api.releases.release_constants import Genre, Platform, ReleaseType


@dataclass(frozen=True)
class NewRelease:
    title: str
    description: str
    release_date: date
    poster_url: str | None
    genres: tuple[Genre, ...]
    type: ReleaseType
    platform: Platform


@dataclass(frozen=True)
class Release:
    """A stored release."""

    id: int
    title: str
    description: str
    release_date: date
    poster_url: str | None
    genres: tuple[Genre, ...]
    type: ReleaseType
    platform: Platform
