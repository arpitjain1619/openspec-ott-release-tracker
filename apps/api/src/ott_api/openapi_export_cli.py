"""CLI: python -m ott_api.openapi_export_cli <output.json> — writes the OpenAPI schema
that packages/shared generates its TypeScript contract types from."""

import argparse
import json
import sys
from collections.abc import Sequence
from pathlib import Path
from typing import Final

from ott_api.common.config import ApiSettings
from ott_api.main import create_app

EXIT_SUCCESS: Final = 0
# Schema generation never serves requests, so CORS and the database are never used;
# a placeholder origin satisfies settings validation without reading the environment.
SCHEMA_ONLY_ORIGIN: Final = "http://localhost"


def export_openapi(output_path: Path) -> None:
    settings = ApiSettings(cors_origins=(SCHEMA_ONLY_ORIGIN,))
    schema = create_app(settings).openapi()
    output_path.write_text(json.dumps(schema, indent=2, sort_keys=True) + "\n", encoding="utf-8")


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Write the API OpenAPI schema to a file.")
    parser.add_argument("output", type=Path, help="destination JSON file")
    export_openapi(parser.parse_args(argv).output)
    return EXIT_SUCCESS


if __name__ == "__main__":
    sys.exit(main())
