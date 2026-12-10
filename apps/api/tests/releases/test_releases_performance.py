"""NFR-2: p95 under 300 ms with ~5,000 releases. Offline, against a temp database."""

import statistics
import time
from datetime import timedelta
from itertools import cycle, islice
from pathlib import Path
from typing import Final

import pytest
from fastapi.testclient import TestClient

from ott_api.releases.release_constants import GENRES, PLATFORMS, RELEASE_TYPES
from ott_api.releases.release_entity import NewRelease
from tests.releases.catalogue_fixture import TODAY
from tests.releases.test_releases_router import build_client

CATALOGUE_SIZE: Final = 5000
REQUESTS_PER_QUERY: Final = 20
P95_BUDGET_MS: Final = 300
PERCENTILE_CUT_POINTS: Final = 20  # statistics.quantiles with n=20 -> index 18 is p95
P95_INDEX: Final = 18
DAYS_IN_WINDOW: Final = 366

QUERIES: Final = (
    "",
    "?platform=netflix",
    "?type=show",
    "?genre=Drama&genre=Crime",
    "?q=film",
    "?sort=-releaseDate",
    "?sort=title",
    "?sort=-title",
    "?platform=sonyliv&type=movie&genre=Action&q=e&sort=title&page=3&pageSize=100",
)


def generated_releases() -> tuple[NewRelease, ...]:
    genres = cycle(GENRES)
    return tuple(
        NewRelease(
            title=f"Generated Film {number:05d}",
            description="A generated release for performance testing.",
            release_date=TODAY + timedelta(days=number % DAYS_IN_WINDOW),
            poster_url=None,
            genres=tuple(islice(genres, 2)),
            type=RELEASE_TYPES[number % len(RELEASE_TYPES)],
            platform=PLATFORMS[number % len(PLATFORMS)],
        )
        for number in range(CATALOGUE_SIZE)
    )


@pytest.fixture(scope="module")
def client(tmp_path_factory: pytest.TempPathFactory) -> TestClient:
    path: Path = tmp_path_factory.mktemp("performance")
    return build_client(path, generated_releases())


def p95_ms(client: TestClient, url: str) -> float:
    durations: list[float] = []
    for _ in range(REQUESTS_PER_QUERY):
        started_at = time.perf_counter()
        response = client.get(url)
        durations.append((time.perf_counter() - started_at) * 1000)
        assert response.status_code == 200
    return statistics.quantiles(durations, n=PERCENTILE_CUT_POINTS)[P95_INDEX]


@pytest.mark.parametrize("query", QUERIES)
def test_list_p95_is_under_budget(client: TestClient, query: str) -> None:
    assert p95_ms(client, f"/api/v1/releases{query}") < P95_BUDGET_MS


def test_detail_p95_is_under_budget(client: TestClient) -> None:
    assert p95_ms(client, "/api/v1/releases/2500") < P95_BUDGET_MS
