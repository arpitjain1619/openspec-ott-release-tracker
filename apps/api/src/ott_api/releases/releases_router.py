"""HTTP layer for GET /releases and GET /releases/{id}."""

import sqlite3
from http import HTTPStatus
from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query

from ott_api.common.clock import Clock
from ott_api.common.dependencies import get_clock, get_connection
from ott_api.common.error_dto import ErrorResponse
from ott_api.common.pagination import PageMeta
from ott_api.releases.release_query_dto import ReleaseListQuery
from ott_api.releases.release_response_dto import (
    ReleaseDetailResponse,
    ReleaseListResponse,
    to_detail_response,
    to_summary_response,
)
from ott_api.releases.releases_query_repository import ReleasesQueryRepository
from ott_api.releases.releases_query_service import ReleasesQueryService

releases_router = APIRouter(prefix="/releases", tags=["releases"])

ErrorResponses = dict[int | str, dict[str, type[ErrorResponse]]]

ERROR_RESPONSES: ErrorResponses = {
    HTTPStatus.BAD_REQUEST.value: {"model": ErrorResponse},
    HTTPStatus.SERVICE_UNAVAILABLE.value: {"model": ErrorResponse},
}


def get_releases_query_service(
    connection: Annotated[sqlite3.Connection, Depends(get_connection)],
    clock: Annotated[Clock, Depends(get_clock)],
) -> ReleasesQueryService:
    return ReleasesQueryService(ReleasesQueryRepository(connection), clock)


ServiceDependency = Annotated[ReleasesQueryService, Depends(get_releases_query_service)]


@releases_router.get("", responses=ERROR_RESPONSES)
def list_releases(
    query: Annotated[ReleaseListQuery, Query()], service: ServiceDependency
) -> ReleaseListResponse:
    request = query.to_request()
    page = service.list_releases(request)
    return ReleaseListResponse(
        data=[to_summary_response(release) for release in page.releases],
        meta=PageMeta(page=request.page, page_size=request.page_size, total=page.total),
    )


@releases_router.get(
    "/{release_id}",
    responses={**ERROR_RESPONSES, HTTPStatus.NOT_FOUND.value: {"model": ErrorResponse}},
)
def get_release(
    release_id: Annotated[int, Path(ge=1)], service: ServiceDependency
) -> ReleaseDetailResponse:
    return to_detail_response(service.get_release(release_id))
