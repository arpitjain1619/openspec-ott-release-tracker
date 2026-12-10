from pathlib import Path

from fastapi.testclient import TestClient

from ott_api.common.config import ApiSettings
from ott_api.main import create_app

HEALTH_PATH = "/api/v1/health"


def test_returns_200_ok_when_database_answers(client: TestClient) -> None:
    response = client.get(HEALTH_PATH)

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}


def test_returns_503_when_database_cannot_be_queried(
    api_settings: ApiSettings, tmp_path: Path
) -> None:
    missing_database = str(tmp_path / "missing" / "db.sqlite")
    settings = api_settings.model_copy(update={"database_path": missing_database})
    client = TestClient(create_app(settings))

    response = client.get(HEALTH_PATH)

    assert response.status_code == 503
    body = response.json()
    assert body["statusCode"] == 503
    assert body["error"] == "ServiceUnavailable"
