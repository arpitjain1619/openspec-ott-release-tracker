"""Database reachability check."""

import sqlite3
from collections.abc import Callable

from ott_api.common.dependencies import DATABASE_UNAVAILABLE_MESSAGE
from ott_api.common.exceptions import ServiceUnavailableError

ConnectionFactory = Callable[[], sqlite3.Connection]


class HealthRepository:
    def __init__(self, connection_factory: ConnectionFactory) -> None:
        self._connection_factory = connection_factory

    def ping(self) -> None:
        try:
            connection = self._connection_factory()
            try:
                connection.execute("SELECT 1").fetchone()
            finally:
                connection.close()
        except sqlite3.Error as error:
            raise ServiceUnavailableError(DATABASE_UNAVAILABLE_MESSAGE) from error
