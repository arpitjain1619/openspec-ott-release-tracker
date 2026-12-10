"""Query-string DTO for GET /releases. Unknown parameters are rejected."""

from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from ott_api.common.pagination import DEFAULT_PAGE, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE
from ott_api.releases.release_constants import (
    MAX_ID_FILTER,
    SEARCH_MAX_LENGTH,
    Genre,
    Platform,
    ReleaseType,
)
from ott_api.releases.release_criteria import DEFAULT_SORT, ReleaseListRequest, SortOption


class ReleaseListQuery(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True, str_strip_whitespace=True)

    platform: list[Platform] = Field(default_factory=list)
    type: list[ReleaseType] = Field(default_factory=list)
    genre: list[Genre] = Field(default_factory=list)
    id: Annotated[list[Annotated[int, Field(ge=1)]], Field(max_length=MAX_ID_FILTER)] = Field(
        default_factory=list
    )
    q: Annotated[str | None, Field(min_length=1, max_length=SEARCH_MAX_LENGTH)] = None
    sort: SortOption = DEFAULT_SORT
    page: Annotated[int, Field(ge=1)] = DEFAULT_PAGE
    page_size: Annotated[int, Field(ge=1, le=MAX_PAGE_SIZE, alias="pageSize")] = DEFAULT_PAGE_SIZE

    def to_request(self) -> ReleaseListRequest:
        return ReleaseListRequest(
            platforms=tuple(dict.fromkeys(self.platform)),
            types=tuple(dict.fromkeys(self.type)),
            genres=tuple(dict.fromkeys(self.genre)),
            search=self.q,
            ids=tuple(dict.fromkeys(self.id)),
            sort=self.sort,
            page=self.page,
            page_size=self.page_size,
        )
