"""FastAPI dependencies shared across feature modules."""

import sqlite3
from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, Request

from ott_api.common.clock import Clock, SystemClock
from ott_api.common.config import ApiSettings
from ott_api.common.database import open_connection
from ott_api.common.exceptions import ServiceUnavailableError

DATABASE_UNAVAILABLE_MESSAGE = "The database is unavailable."


def get_settings(request: Request) -> ApiSettings:
    settings = request.app.state.settings
    if not isinstance(settings, ApiSettings):
        raise TypeError("app.state.settings must be set by create_app")
    return settings


def get_clock() -> Clock:
    """Overridden in tests with a fixed clock."""
    return SystemClock()


def get_connection(
    settings: Annotated[ApiSettings, Depends(get_settings)],
) -> Iterator[sqlite3.Connection]:
    """One connection per request, always closed afterwards."""
    try:
        connection = open_connection(settings.database_path)
    except sqlite3.Error as error:
        raise ServiceUnavailableError(DATABASE_UNAVAILABLE_MESSAGE) from error
    try:
        yield connection
    finally:
        connection.close()
