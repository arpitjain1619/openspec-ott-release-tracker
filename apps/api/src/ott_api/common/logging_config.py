"""Structured JSON logging for the API and CLIs."""

import json
import logging
import sys
from datetime import datetime, timezone
from typing import Final

from ott_api.common.config import LogLevel
from ott_api.common.request_context import request_id_var

FIELDS_ATTRIBUTE: Final = "fields"


class JsonFormatter(logging.Formatter):
    """Formats each record as one JSON object with level, message and requestId."""

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, object] = {
            "timestamp": datetime.fromtimestamp(record.created, tz=timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "requestId": request_id_var.get(),
        }
        fields = getattr(record, FIELDS_ATTRIBUTE, None)
        if isinstance(fields, dict):
            payload.update(fields)
        if record.exc_info:
            payload["exception"] = self.formatException(record.exc_info)
        return json.dumps(payload, default=str)


def log_fields(**fields: object) -> dict[str, dict[str, object]]:
    """Builds the `extra` argument that attaches structured fields to a log record."""
    return {FIELDS_ATTRIBUTE: fields}


def configure_logging(level: LogLevel) -> None:
    """Installs the JSON handler on the root logger once; later calls only set the level."""
    root_logger = logging.getLogger()
    root_logger.setLevel(level)
    has_json_handler = any(
        isinstance(handler.formatter, JsonFormatter) for handler in root_logger.handlers
    )
    if has_json_handler:
        return
    handler = logging.StreamHandler(sys.stderr)
    handler.setFormatter(JsonFormatter())
    root_logger.addHandler(handler)
