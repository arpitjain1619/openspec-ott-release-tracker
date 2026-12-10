"""HTTP layer for GET /health."""

from functools import partial
from http import HTTPStatus
from typing import Annotated

from fastapi import APIRouter, Depends

from ott_api.common.config import ApiSettings
from ott_api.common.database import open_connection
from ott_api.common.dependencies import get_settings
from ott_api.common.error_dto import ErrorResponse
from ott_api.health.health_dto import HealthResponse
from ott_api.health.health_repository import HealthRepository
from ott_api.health.health_service import HealthService

health_router = APIRouter(tags=["health"])


def get_health_service(settings: Annotated[ApiSettings, Depends(get_settings)]) -> HealthService:
    repository = HealthRepository(partial(open_connection, settings.database_path))
    return HealthService(repository)


@health_router.get(
    "/health",
    responses={HTTPStatus.SERVICE_UNAVAILABLE.value: {"model": ErrorResponse}},
)
def get_health(service: Annotated[HealthService, Depends(get_health_service)]) -> HealthResponse:
    report = service.check()
    return HealthResponse(status=report.status, database=report.database)
