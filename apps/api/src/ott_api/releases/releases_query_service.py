"""Business rules for reading the catalogue: the rolling window and not-found."""

from datetime import date, timedelta

from ott_api.common.clock import Clock
from ott_api.common.exceptions import NotFoundError
from ott_api.releases.release_constants import ROLLING_WINDOW_DAYS
from ott_api.releases.release_criteria import ReleaseCriteria, ReleaseListRequest
from ott_api.releases.release_entity import Release
from ott_api.releases.releases_query_repository import ReleasePage, ReleasesQueryRepository


class ReleasesQueryService:
    def __init__(self, repository: ReleasesQueryRepository, clock: Clock) -> None:
        self._repository = repository
        self._clock = clock

    def list_releases(self, request: ReleaseListRequest) -> ReleasePage:
        window_start, window_end = self._window()
        criteria = ReleaseCriteria(request, window_start, window_end)
        return self._repository.find_page(criteria)

    def get_release(self, release_id: int) -> Release:
        """Raises NotFoundError for unknown ids and for releases outside the window,
        so a detail URL never shows what the list hides (FR-2, FR-9)."""
        release = self._repository.find_by_id(release_id)
        window_start, window_end = self._window()
        if release is None or not window_start <= release.release_date <= window_end:
            raise NotFoundError(f"Release {release_id} was not found.")
        return release

    def _window(self) -> tuple[date, date]:
        today = self._clock.today()
        return today, today + timedelta(days=ROLLING_WINDOW_DAYS)
