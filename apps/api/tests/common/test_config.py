import pytest
from pydantic import ValidationError

from ott_api.common.config import ApiSettings
from ott_api.main import create_app


def test_fails_startup_when_cors_allowlist_is_empty(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("OTT_CORS_ORIGINS", " , ")

    with pytest.raises(ValidationError) as error:
        create_app()

    assert "cors_origins" in str(error.value)


def test_fails_startup_when_cors_allowlist_is_missing() -> None:
    with pytest.raises(ValidationError) as error:
        create_app()

    assert "cors_origins" in str(error.value)


def test_fails_startup_when_log_level_is_invalid(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("OTT_CORS_ORIGINS", "http://localhost:5173")
    monkeypatch.setenv("OTT_LOG_LEVEL", "LOUD")

    with pytest.raises(ValidationError) as error:
        create_app()

    assert "log_level" in str(error.value)


def test_rejects_wildcard_cors_origin(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("OTT_CORS_ORIGINS", "*")

    with pytest.raises(ValidationError) as error:
        ApiSettings()

    assert "wildcard" in str(error.value)


def test_parses_comma_separated_cors_origins(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("OTT_CORS_ORIGINS", "http://a.test, http://b.test")

    settings = ApiSettings()

    assert settings.cors_origins == ("http://a.test", "http://b.test")
