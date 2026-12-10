"""CLI: python -m ott_api.releases.releases_import_cli <file.json> — replaces the catalogue."""

import argparse
import json
import logging
import sys
from collections.abc import Sequence
from pathlib import Path
from typing import Final

from ott_api.common.clock import Clock, SystemClock
from ott_api.common.config import DatabaseSettings
from ott_api.common.database import open_connection
from ott_api.common.exceptions import DomainError
from ott_api.common.logging_config import configure_logging, log_fields
from ott_api.releases.releases_import_service import ImportRejectedError, ReleasesImportService
from ott_api.releases.releases_repository import ReleasesRepository

EXIT_SUCCESS: Final = 0
EXIT_FAILURE: Final = 1

logger = logging.getLogger(__name__)


class SeedFileError(Exception):
    """The seed file is missing, unreadable, or not a JSON array."""


def read_rows(file_path: Path) -> list[object]:
    try:
        content = json.loads(file_path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as error:
        raise SeedFileError(f"cannot read releases from {file_path}: {error}") from error
    if not isinstance(content, list):
        raise SeedFileError(f"{file_path} must contain a JSON array of releases")
    return content


def log_rejection(error: ImportRejectedError, row_count: int) -> None:
    for row_error in error.row_errors:
        logger.error(
            "release rejected",
            extra=log_fields(index=row_error.index, reasons=list(row_error.messages)),
        )
    logger.error(
        "import failed",
        extra=log_fields(imported=0, rejected=len(error.row_errors), total=row_count),
    )


def run_import(file_path: Path, database_path: str, clock: Clock) -> int:
    try:
        rows = read_rows(file_path)
    except SeedFileError as error:
        logger.error("import failed", extra=log_fields(reason=str(error)))
        return EXIT_FAILURE
    connection = open_connection(database_path)
    try:
        service = ReleasesImportService(ReleasesRepository(connection), clock)
        result = service.import_releases(rows)
    except ImportRejectedError as error:
        log_rejection(error, len(rows))
        return EXIT_FAILURE
    except DomainError as error:
        logger.error("import failed", extra=log_fields(reason=error.message))
        return EXIT_FAILURE
    finally:
        connection.close()
    logger.info("import complete", extra=log_fields(imported=result.imported_count, rejected=0))
    return EXIT_SUCCESS


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Replace the releases catalogue from JSON.")
    parser.add_argument("file", type=Path, help="path to a JSON array of releases")
    arguments = parser.parse_args(argv)
    configure_logging("INFO")
    return run_import(arguments.file, DatabaseSettings().database_path, SystemClock())


if __name__ == "__main__":
    sys.exit(main())
