"""Input DTO for one release in the import JSON file."""

import re
from datetime import date
from typing import Annotated

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    HttpUrl,
    StrictInt,
    StrictStr,
    field_validator,
    model_validator,
)

from ott_api.releases.release_constants import (
    DESCRIPTION_MAX_LENGTH,
    ISO_DATE_PATTERN,
    MAX_RELEASE_OFFSET_DAYS,
    REQUIRED_POSTER_SCHEME,
    TITLE_MAX_LENGTH,
    Genre,
    Platform,
    ReleaseType,
)

DATE_FIELDS_MESSAGE = "exactly one of releaseDate or releaseOffsetDays is required"


class ReleaseImportDto(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True, str_strip_whitespace=True)

    title: Annotated[StrictStr, Field(min_length=1, max_length=TITLE_MAX_LENGTH)]
    description: Annotated[StrictStr, Field(min_length=1, max_length=DESCRIPTION_MAX_LENGTH)]
    release_date: date | None = Field(default=None, alias="releaseDate")
    release_offset_days: Annotated[
        StrictInt | None, Field(ge=0, le=MAX_RELEASE_OFFSET_DAYS, alias="releaseOffsetDays")
    ] = None
    poster_url: HttpUrl | None = Field(default=None, alias="posterUrl")
    genres: Annotated[list[Genre], Field(min_length=1)]
    type: ReleaseType
    platform: Platform

    @field_validator("release_date", mode="before")
    @classmethod
    def require_plain_iso_date(cls, value: object) -> object:
        # Pydantic would also accept datetimes and timestamps; A1 allows calendar dates only.
        if value is None:
            return value
        if not isinstance(value, str) or not re.fullmatch(ISO_DATE_PATTERN, value):
            raise ValueError("must be an ISO calendar date in the form YYYY-MM-DD")
        return value

    @field_validator("poster_url")
    @classmethod
    def require_https(cls, value: HttpUrl | None) -> HttpUrl | None:
        if value is not None and value.scheme != REQUIRED_POSTER_SCHEME:
            raise ValueError("must be an https URL")
        return value

    @field_validator("genres")
    @classmethod
    def reject_repeated_genres(cls, value: list[Genre]) -> list[Genre]:
        if len(set(value)) != len(value):
            raise ValueError("must not repeat a genre")
        return value

    @model_validator(mode="after")
    def require_exactly_one_date_field(self) -> "ReleaseImportDto":
        has_date = self.release_date is not None
        has_offset = self.release_offset_days is not None
        if has_date == has_offset:
            raise ValueError(DATE_FIELDS_MESSAGE)
        return self
