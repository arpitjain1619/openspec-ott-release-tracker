import json
from collections.abc import Callable

from fastapi.testclient import TestClient

HEALTH_PATH = "/api/v1/health"


def test_reuses_valid_incoming_request_id(client: TestClient) -> None:
    response = client.get(HEALTH_PATH, headers={"X-Request-Id": "abc-123"})

    assert response.headers["X-Request-Id"] == "abc-123"


def test_generates_request_id_when_none_is_sent(client: TestClient) -> None:
    response = client.get(HEALTH_PATH)

    assert response.headers["X-Request-Id"] != ""


def test_replaces_malformed_request_id(client: TestClient) -> None:
    response = client.get(HEALTH_PATH, headers={"X-Request-Id": "bad id with spaces"})

    assert response.headers["X-Request-Id"] != "bad id with spaces"
    assert response.headers["X-Request-Id"] != ""


def test_logs_one_structured_line_per_request(
    client: TestClient, json_log_lines: Callable[[], list[str]]
) -> None:
    client.get(HEALTH_PATH, headers={"X-Request-Id": "abc-123"})

    entries = [json.loads(line) for line in json_log_lines()]
    request_entries = [entry for entry in entries if entry["message"] == "request completed"]
    assert len(request_entries) == 1
    entry = request_entries[0]
    assert entry["level"] == "INFO"
    assert entry["requestId"] == "abc-123"
    assert entry["method"] == "GET"
    assert entry["path"] == HEALTH_PATH
    assert entry["status"] == 200
    assert isinstance(entry["durationMs"], float | int)
