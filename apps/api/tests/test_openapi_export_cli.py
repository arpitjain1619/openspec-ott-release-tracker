import json
from pathlib import Path

from ott_api.openapi_export_cli import EXIT_SUCCESS, main


def test_writes_schema_with_health_and_error_models(tmp_path: Path) -> None:
    output_path = tmp_path / "openapi.json"

    exit_code = main([str(output_path)])

    assert exit_code == EXIT_SUCCESS
    schema = json.loads(output_path.read_text(encoding="utf-8"))
    assert "/api/v1/health" in schema["paths"]
    assert {"HealthResponse", "ErrorResponse"} <= set(schema["components"]["schemas"])
