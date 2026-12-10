from datetime import date

import pytest

from ott_api.common.exceptions import NotFoundError
from ott_api.releases.releases_query_repository import ReleasesQueryRepository
from ott_api.releases.releases_query_service import ReleasesQueryService
from ott_api.releases.releases_repository import ReleasesRepository
from tests.releases.catalogue_fixture import DEFAULT_REQUEST, new_release
from tests.support import FixedClock, create_migrated_memory_database

TODAY = date(2026, 12, 9)

# Ids 1-4: the day before the window, its first day, its last day, the day after.
EDGE_RELEASES = (
    new_release("Day Before", date(2026, 12, 8), "netflix"),
    new_release("First Day", date(2026, 12, 9), "netflix"),
    new_release("Last Day", date(2027, 12, 9), "netflix"),
    new_release("Day After", date(2027, 12, 10), "netflix"),
)


@pytest.fixture
def service() -> ReleasesQueryService:
    connection = create_migrated_memory_database()
    ReleasesRepository(connection).replace_all(EDGE_RELEASES)
    return ReleasesQueryService(ReleasesQueryRepository(connection), FixedClock(TODAY))


def test_lists_releases_from_today_through_today_plus_365_days(
    service: ReleasesQueryService,
) -> None:
    page = service.list_releases(DEFAULT_REQUEST)

    assert [release.title for release in page.releases] == ["First Day", "Last Day"]
    assert page.total == 2


@pytest.mark.parametrize("release_id", [2, 3])
def test_returns_release_inside_the_window(service: ReleasesQueryService, release_id: int) -> None:
    assert service.get_release(release_id).id == release_id


@pytest.mark.parametrize("release_id", [1, 4, 999])
def test_raises_not_found_outside_the_window_or_for_unknown_id(
    service: ReleasesQueryService, release_id: int
) -> None:
    with pytest.raises(NotFoundError):
        service.get_release(release_id)
