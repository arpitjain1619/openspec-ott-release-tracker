"""Global translation of exceptions into the shared error response shape."""

import logging
from collections.abc import Mapping, Sequence
from http import HTTPStatus
from typing import Final

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from ott_api.common.error_dto import ErrorResponse
from ott_api.common.exceptions import DomainError, NotFoundError, ServiceUnavailableError

logger = logging.getLogger(__name__)

UNEXPECTED_ERROR_MESSAGE: Final = "An unexpected error occurred."
INVALID_REQUEST_MESSAGE: Final = "The request parameters are invalid."
DOMAIN_ERROR_STATUS: Final[Mapping[type[DomainError], HTTPStatus]] = {
    NotFoundError: HTTPStatus.NOT_FOUND,
    ServiceUnavailableError: HTTPStatus.SERVICE_UNAVAILABLE,
}


def error_name(status: HTTPStatus) -> str:
    """Turns an HTTP status phrase into a PascalCase name, e.g. 404 -> 'NotFound'."""
    return status.phrase.title().replace(" ", "").replace("-", "")


def build_error_response(
    status: HTTPStatus,
    message: str,
    details: Mapping[str, object] | Sequence[object] | None = None,
) -> JSONResponse:
    body = ErrorResponse(
        status_code=status.value,
        error=error_name(status),
        message=message,
        details=jsonable_encoder(details),
    )
    return JSONResponse(
        status_code=status.value, content=body.model_dump(by_alias=True, exclude_none=True)
    )


def build_unexpected_error_response() -> JSONResponse:
    return build_error_response(HTTPStatus.INTERNAL_SERVER_ERROR, UNEXPECTED_ERROR_MESSAGE)


async def handle_http_exception(_: Request, error: Exception) -> JSONResponse:
    if not isinstance(error, StarletteHTTPException):
        raise error
    return build_error_response(HTTPStatus(error.status_code), str(error.detail))


async def handle_validation_error(_: Request, error: Exception) -> JSONResponse:
    if not isinstance(error, RequestValidationError):
        raise error
    return build_error_response(HTTPStatus.BAD_REQUEST, INVALID_REQUEST_MESSAGE, error.errors())


async def handle_domain_error(_: Request, error: Exception) -> JSONResponse:
    if not isinstance(error, DomainError):
        raise error
    status = DOMAIN_ERROR_STATUS.get(type(error), HTTPStatus.INTERNAL_SERVER_ERROR)
    if status >= HTTPStatus.INTERNAL_SERVER_ERROR:
        logger.warning("request failed: %s", error.message)
    return build_error_response(status, error.message, error.details)


def register_error_handlers(app: FastAPI) -> None:
    """Unexpected exceptions are translated by the request context middleware instead,
    so that their responses still carry the request ID header."""
    app.add_exception_handler(StarletteHTTPException, handle_http_exception)
    app.add_exception_handler(RequestValidationError, handle_validation_error)
    app.add_exception_handler(DomainError, handle_domain_error)
