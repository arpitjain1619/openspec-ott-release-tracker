from datetime import timedelta
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from ott_api.common.config import ApiSettings
from ott_api.common.database import open_connection
from ott_api.common.dependencies import get_clock
from ott_api.main import create_app
from ott_api.migrations.migration_runner import apply_migrations
from ott_api.releases.release_entity import NewRelease
from ott_api.releases.releases_repository import ReleasesRepository
from tests.conftest import ALLOWED_ORIGIN
from tests.releases.catalogue_fixture import CATALOGUE, TODAY, new_release
from tests.support import FixedClock

RELEASES_PATH = "/api/v1/releases"
THIRTY_RELEASES = tuple(
    new_release(f"Release {number:02d}", TODAY + timedelta(days=number), "netflix")
    for number in range(30)
)


def build_client(tmp_path: Path, releases: tuple[NewRelease, ...]) -> TestClient:
    database_path = str(tmp_path / "releases.sqlite")
    connection = open_connection(database_path, is_create_allowed=True)
    apply_migrations(connection)
    ReleasesRepository(connection).replace_all(releases)
    connection.close()
    settings = ApiSettings(database_path=database_path, cors_origins=(ALLOWED_ORIGIN,))
    app = create_app(settings)
    app.dependency_overrides[get_clock] = lambda: FixedClock(TODAY)
    return TestClient(app)


@pytest.fixture
def client(tmp_path: Path) -> TestClient:
    return build_client(tmp_path, CATALOGUE)


@pytest.fixture
def large_client(tmp_path: Path) -> TestClient:
    return build_client(tmp_path, THIRTY_RELEASES)


def listed_ids(response_json: dict[str, object]) -> list[int]:
    data = response_json["data"]
    assert isinstance(data, list)
    return [int(item["id"]) for item in data]


def test_default_list_returns_first_page_envelope(large_client: TestClient) -> None:
    response = large_client.get(RELEASES_PATH)

    assert response.status_code == 200
    body = response.json()
    assert len(body["data"]) == 20
    assert body["meta"] == {"page": 1, "pageSize": 20, "total": 30}


def test_list_items_use_camel_case_and_omit_description(client: TestClient) -> None:
    item = client.get(RELEASES_PATH).json()["data"][0]

    assert item == {
        "id": 1,
        "title": "Monsoon Letters",
        "releaseDate": "2027-01-10",
        "posterUrl": "https://images.example/15.jpg",
        "genres": ["Drama", "Romance"],
        "type": "movie",
        "platform": "netflix",
    }


def test_returns_empty_data_when_nothing_matches(client: TestClient) -> None:
    body = client.get(RELEASES_PATH, params={"genre": "War"}).json()

    assert body["data"] == []
    assert body["meta"]["total"] == 0


def test_accepts_repeated_parameters(client: TestClient) -> None:
    response = client.get(f"{RELEASES_PATH}?platform=netflix&platform=sonyliv")

    assert listed_ids(response.json()) == [1, 2, 4, 5]


def test_combines_type_and_genre_filters(client: TestClient) -> None:
    response = client.get(f"{RELEASES_PATH}?type=show&genre=Drama&genre=Crime")

    assert listed_ids(response.json()) == [3, 5]


def test_searches_and_sorts(client: TestClient) -> None:
    response = client.get(RELEASES_PATH, params={"q": "monsoon", "sort": "title"})

    assert listed_ids(response.json()) == [2, 1]


def test_lists_requested_ids_in_date_order(client: TestClient) -> None:
    response = client.get(f"{RELEASES_PATH}?id=4&id=1&id=3")

    assert response.status_code == 200
    body = response.json()
    assert listed_ids(body) == [1, 3, 4]
    assert body["meta"]["total"] == 3


def test_skips_unknown_and_out_of_window_ids(client: TestClient) -> None:
    body = client.get(f"{RELEASES_PATH}?id=1&id=7&id=999").json()

    assert listed_ids(body) == [1]
    assert body["meta"]["total"] == 1


def test_returns_empty_data_when_no_id_matches(client: TestClient) -> None:
    body = client.get(f"{RELEASES_PATH}?id=7&id=8").json()

    assert body["data"] == []
    assert body["meta"]["total"] == 0


def test_lists_a_duplicate_id_once(client: TestClient) -> None:
    body = client.get(f"{RELEASES_PATH}?id=1&id=1").json()

    assert listed_ids(body) == [1]
    assert body["meta"]["total"] == 1


def test_combines_ids_with_other_filters(client: TestClient) -> None:
    response = client.get(f"{RELEASES_PATH}?id=1&id=2&platform=netflix")

    assert listed_ids(response.json()) == [1]


def test_pages_past_the_end_return_empty_data(large_client: TestClient) -> None:
    body = large_client.get(RELEASES_PATH, params={"page": 5}).json()

    assert body["data"] == []
    assert body["meta"]["total"] == 30


def test_second_page_holds_the_remaining_releases(large_client: TestClient) -> None:
    body = large_client.get(RELEASES_PATH, params={"page": 2, "pageSize": 20}).json()

    assert [item["title"] for item in body["data"]] == [
        f"Release {number:02d}" for number in range(20, 30)
    ]


@pytest.mark.parametrize(
    ("query", "expected_text"),
    [
        ("platform=primevideo", "primevideo"),
        ("sort=popularity", "releaseDate"),
        ("limit=5", "limit"),
        ("pageSize=101", "pageSize"),
        ("page=0", "page"),
        ("q=" + "x" * 101, "q"),
        ("id=abc", "id"),
        ("id=0", "id"),
        ("&".join(f"id={number}" for number in range(1, 102)), "id"),
    ],
)
def test_invalid_query_returns_400_shape(
    client: TestClient, query: str, expected_text: str
) -> None:
    response = client.get(f"{RELEASES_PATH}?{query}")

    assert response.status_code == 400
    body = response.json()
    assert body["statusCode"] == 400
    assert body["error"] == "BadRequest"
    assert expected_text in str(body["details"])


def test_detail_returns_all_fields(client: TestClient) -> None:
    response = client.get(f"{RELEASES_PATH}/1")

    assert response.status_code == 200
    assert response.json() == {
        "id": 1,
        "title": "Monsoon Letters",
        "description": "Description of Monsoon Letters.",
        "releaseDate": "2027-01-10",
        "posterUrl": "https://images.example/15.jpg",
        "genres": ["Drama", "Romance"],
        "type": "movie",
        "platform": "netflix",
    }


@pytest.mark.parametrize("release_id", ["99999", "7"])
def test_detail_returns_404_for_unknown_or_out_of_window_id(
    client: TestClient, release_id: str
) -> None:
    response = client.get(f"{RELEASES_PATH}/{release_id}")

    assert response.status_code == 404
    assert response.json()["error"] == "NotFound"


@pytest.mark.parametrize("release_id", ["abc", "0"])
def test_detail_returns_400_for_invalid_id(client: TestClient, release_id: str) -> None:
    response = client.get(f"{RELEASES_PATH}/{release_id}")

    assert response.status_code == 400
    assert response.json()["error"] == "BadRequest"


def test_list_returns_503_when_database_is_missing(tmp_path: Path) -> None:
    settings = ApiSettings(
        database_path=str(tmp_path / "missing.sqlite"), cors_origins=(ALLOWED_ORIGIN,)
    )

    response = TestClient(create_app(settings)).get(RELEASES_PATH)

    assert response.status_code == 503
    assert response.json()["error"] == "ServiceUnavailable"
