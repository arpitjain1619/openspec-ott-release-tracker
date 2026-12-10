"""CLI: python -m ott_api.migrations.migrate_cli — brings the database schema up to date."""

import logging
import sqlite3
import sys
from typing import Final

from ott_api.common.config import DatabaseSettings
from ott_api.common.database import open_connection
from ott_api.common.logging_config import configure_logging, log_fields
from ott_api.migrations.migration_runner import apply_migrations

EXIT_SUCCESS: Final = 0
EXIT_FAILURE: Final = 1

logger = logging.getLogger(__name__)


def run_migrations(database_path: str) -> int:
    connection = open_connection(database_path, is_create_allowed=True)
    try:
        applied = apply_migrations(connection)
    except sqlite3.Error:
        logger.exception("migration failed", extra=log_fields(databasePath=database_path))
        return EXIT_FAILURE
    finally:
        connection.close()
    logger.info(
        "migrations complete", extra=log_fields(applied=applied, databasePath=database_path)
    )
    return EXIT_SUCCESS


def main() -> int:
    configure_logging("INFO")
    return run_migrations(DatabaseSettings().database_path)


if __name__ == "__main__":
    sys.exit(main())
