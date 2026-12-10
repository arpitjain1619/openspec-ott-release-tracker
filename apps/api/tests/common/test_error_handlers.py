from fastapi import FastAPI
from fastapi.testclient import TestClient

from ott_api.common.config import ApiSettings
from ott_api.main import create_app


def build_app_with_test_routes(settings: ApiSettings) -> FastAPI:
    app = create_app(settings)

    @app.get("/api/v1/test-failure")
    def fail() -> None:
        raise RuntimeError("secret internal detail")

    @app.get("/api/v1/test-number")
    def number(value: int) -> int:
        return value

    return app


def test_returns_404_shape_for_unknown_route(client: TestClient) -> None:
    response = client.get("/api/v1/does-not-exist")

    assert response.status_code == 404
    body = response.json()
    assert body["statusCode"] == 404
    assert body["error"] == "NotFound"
    assert body["message"] != ""


def test_returns_500_shape_without_stack_trace(api_settings: ApiSettings) -> None:
    client = TestClient(build_app_with_test_routes(api_settings), raise_server_exceptions=False)

    response = client.get("/api/v1/test-failure")

    assert response.status_code == 500
    assert response.json() == {
        "statusCode": 500,
        "error": "InternalServerError",
        "message": "An unexpected error occurred.",
    }
    assert "secret internal detail" not in response.text
    assert response.headers["X-Request-Id"] != ""


def test_returns_400_shape_for_invalid_query_param(api_settings: ApiSettings) -> None:
    client = TestClient(build_app_with_test_routes(api_settings))

    response = client.get("/api/v1/test-number", params={"value": "not-a-number"})

    assert response.status_code == 400
    body = response.json()
    assert body["error"] == "BadRequest"
    assert isinstance(body["details"], list)
