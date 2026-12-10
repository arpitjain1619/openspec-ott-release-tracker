"""Per-request context shared between middleware and logging."""

from contextvars import ContextVar
from typing import Final

NO_REQUEST_ID: Final = "-"

request_id_var: ContextVar[str] = ContextVar("request_id", default=NO_REQUEST_ID)
