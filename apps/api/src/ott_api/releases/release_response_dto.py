"""Response DTOs for the releases endpoints, mapped from entities."""

from datetime import date

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

from ott_api.common.pagination import PageMeta
from ott_api.releases.release_constants import Genre, Platform, ReleaseType
from ott_api.releases.release_entity import Release

RESPONSE_CONFIG = ConfigDict(
    alias_generator=to_camel, populate_by_name=True, frozen=True, extra="forbid"
)


class ReleaseSummaryResponse(BaseModel):
    model_config = RESPONSE_CONFIG

    id: int
    title: str
    release_date: date
    poster_url: str | None
    genres: list[Genre]
    type: ReleaseType
    platform: Platform


class ReleaseDetailResponse(ReleaseSummaryResponse):
    description: str


class ReleaseListResponse(BaseModel):
    model_config = RESPONSE_CONFIG

    data: list[ReleaseSummaryResponse]
    meta: PageMeta


def to_summary_response(release: Release) -> ReleaseSummaryResponse:
    return ReleaseSummaryResponse(
        id=release.id,
        title=release.title,
        release_date=release.release_date,
        poster_url=release.poster_url,
        genres=list(release.genres),
        type=release.type,
        platform=release.platform,
    )


def to_detail_response(release: Release) -> ReleaseDetailResponse:
    summary = to_summary_response(release)
    return ReleaseDetailResponse(**summary.model_dump(), description=release.description)
