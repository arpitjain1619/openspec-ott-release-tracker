"""Shared fixtures: isolated settings, a test client, and captured JSON log lines."""

import io
import logging
from collections.abc import Callable, Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from ott_api.common.config import ApiSettings
from ott_api.common.database import open_connection
from ott_api.common.logging_config import JsonFormatter
from ott_api.main import create_app

ALLOWED_ORIGIN = "http://localhost:5173"


@pytest.fixture(autouse=True)
def isolated_environment(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    """Keeps a developer's OTT_* variables and .env file out of the tests."""
    for name in ("OTT_DATABASE_PATH", "OTT_CORS_ORIGINS", "OTT_LOG_LEVEL"):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.chdir(tmp_path)


@pytest.fixture
def database_path(tmp_path: Path) -> str:
    path = tmp_path / "test.sqlite"
    open_connection(str(path), is_create_allowed=True).close()
    return str(path)


@pytest.fixture
def api_settings(database_path: str) -> ApiSettings:
    return ApiSettings(
        database_path=database_path, cors_origins=(ALLOWED_ORIGIN,), log_level="INFO"
    )


@pytest.fixture
def client(api_settings: ApiSettings) -> TestClient:
    return TestClient(create_app(api_settings))


@pytest.fixture
def json_log_lines() -> Iterator[Callable[[], list[str]]]:
    """Collects log records formatted as JSON at emit time, while request context is set."""
    stream = io.StringIO()
    handler = logging.StreamHandler(stream)
    handler.setFormatter(JsonFormatter())
    root_logger = logging.getLogger()
    root_logger.addHandler(handler)
    yield lambda: stream.getvalue().splitlines()
    root_logger.removeHandler(handler)
