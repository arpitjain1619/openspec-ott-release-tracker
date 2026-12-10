"""Assigns a correlation ID to each request, logs it, and contains unexpected errors."""

import logging
import re
import time
import uuid
from typing import Final

from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import Response

from ott_api.common.error_handlers import build_unexpected_error_response
from ott_api.common.logging_config import log_fields
from ott_api.common.request_context import request_id_var

logger = logging.getLogger(__name__)

REQUEST_ID_HEADER: Final = "X-Request-Id"
VALID_REQUEST_ID: Final = re.compile(r"^[A-Za-z0-9._-]{1,128}$")
MILLISECONDS_PER_SECOND: Final = 1000


def resolve_request_id(incoming: str | None) -> str:
    """Reuses a well-formed client ID so logs can be correlated across services."""
    if incoming is not None and VALID_REQUEST_ID.fullmatch(incoming):
        return incoming
    return str(uuid.uuid4())


class RequestContextMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        request_id = resolve_request_id(request.headers.get(REQUEST_ID_HEADER))
        token = request_id_var.set(request_id)
        started_at = time.perf_counter()
        try:
            response = await self._call_safely(request, call_next)
            response.headers[REQUEST_ID_HEADER] = request_id
            duration_ms = round((time.perf_counter() - started_at) * MILLISECONDS_PER_SECOND, 2)
            logger.info(
                "request completed",
                extra=log_fields(
                    method=request.method,
                    path=request.url.path,
                    status=response.status_code,
                    durationMs=duration_ms,
                ),
            )
            return response
        finally:
            request_id_var.reset(token)

    @staticmethod
    async def _call_safely(request: Request, call_next: RequestResponseEndpoint) -> Response:
        try:
            return await call_next(request)
        except Exception:
            # Last-resort translation: log the details, return the shared 500 shape
            # without leaking internals to the client.
            logger.exception("unhandled error")
            return build_unexpected_error_response()
