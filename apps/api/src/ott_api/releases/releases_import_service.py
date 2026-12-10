"""Business rules for importing the releases catalogue (FR-10, D1)."""

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, timedelta

from pydantic import ValidationError
from pydantic_core import ErrorDetails

from ott_api.common.clock import Clock
from ott_api.common.exceptions import DomainError
from ott_api.releases.release_entity import NewRelease
from ott_api.releases.release_import_dto import ReleaseImportDto
from ott_api.releases.releases_repository import ReleasesRepository

DuplicateKey = tuple[str, str, date]


@dataclass(frozen=True)
class RowError:
    index: int
    messages: tuple[str, ...]


@dataclass(frozen=True)
class ImportResult:
    imported_count: int


class ImportRejectedError(DomainError):
    """At least one row is invalid, so nothing was imported."""

    def __init__(self, row_errors: Sequence[RowError]) -> None:
        super().__init__(f"{len(row_errors)} release(s) rejected; nothing was imported")
        self.row_errors = tuple(row_errors)


def describe_error(error: ErrorDetails) -> str:
    location = ".".join(str(part) for part in error["loc"]) or "release"
    message = f"{location}: {error['msg']}"
    if error["type"] == "literal_error":
        message += f" (got {error['input']!r})"
    return message


def to_entity(dto: ReleaseImportDto, today: date) -> NewRelease:
    release_date = dto.release_date
    if release_date is None:
        # The DTO guarantees an offset whenever the absolute date is absent.
        release_date = today + timedelta(days=dto.release_offset_days or 0)
    return NewRelease(
        title=dto.title,
        description=dto.description,
        release_date=release_date,
        poster_url=str(dto.poster_url) if dto.poster_url is not None else None,
        genres=tuple(dto.genres),
        type=dto.type,
        platform=dto.platform,
    )


class ReleasesImportService:
    def __init__(self, repository: ReleasesRepository, clock: Clock) -> None:
        self._repository = repository
        self._clock = clock

    def import_releases(self, rows: Sequence[object]) -> ImportResult:
        """All-or-nothing: raises ImportRejectedError listing every invalid row."""
        releases, row_errors = self._validate_all(rows)
        if row_errors:
            raise ImportRejectedError(row_errors)
        self._repository.replace_all(releases)
        return ImportResult(imported_count=len(releases))

    def _validate_all(self, rows: Sequence[object]) -> tuple[list[NewRelease], list[RowError]]:
        today = self._clock.today()
        releases: list[NewRelease] = []
        row_errors: list[RowError] = []
        first_index_by_key: dict[DuplicateKey, int] = {}
        for index, row in enumerate(rows):
            try:
                release = to_entity(ReleaseImportDto.model_validate(row), today)
            except ValidationError as error:
                messages = tuple(describe_error(detail) for detail in error.errors())
                row_errors.append(RowError(index, messages))
                continue
            key = (release.title, release.platform, release.release_date)
            if key in first_index_by_key:
                duplicate_message = f"duplicate of release at index {first_index_by_key[key]}"
                row_errors.append(RowError(index, (duplicate_message,)))
                continue
            first_index_by_key[key] = index
            releases.append(release)
        return releases, row_errors
