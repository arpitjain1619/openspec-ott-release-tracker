from datetime import date
from typing import Annotated

from fastapi import Depends
from fastapi.testclient import TestClient

from ott_api.common.clock import Clock
from ott_api.common.config import ApiSettings
from ott_api.common.dependencies import get_clock
from ott_api.main import create_app
from tests.support import FixedClock


def test_get_clock_can_be_overridden_with_a_fixed_clock(api_settings: ApiSettings) -> None:
    app = create_app(api_settings)

    @app.get("/api/v1/test-today")
    def today(clock: Annotated[Clock, Depends(get_clock)]) -> str:
        return clock.today().isoformat()

    app.dependency_overrides[get_clock] = lambda: FixedClock(date(2026, 12, 9))

    response = TestClient(app).get("/api/v1/test-today")

    assert response.json() == "2026-12-09"
