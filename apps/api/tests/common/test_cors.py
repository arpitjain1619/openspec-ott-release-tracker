from fastapi.testclient import TestClient

from tests.conftest import ALLOWED_ORIGIN

HEALTH_PATH = "/api/v1/health"


def test_sets_allow_origin_for_allowed_origin(client: TestClient) -> None:
    response = client.get(HEALTH_PATH, headers={"Origin": ALLOWED_ORIGIN})

    assert response.headers["Access-Control-Allow-Origin"] == ALLOWED_ORIGIN


def test_omits_allow_origin_for_disallowed_origin(client: TestClient) -> None:
    response = client.get(HEALTH_PATH, headers={"Origin": "https://evil.test"})

    assert "Access-Control-Allow-Origin" not in response.headers
