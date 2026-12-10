"""Health business rules: the service is healthy when the database answers."""

from dataclasses import dataclass
from typing import Literal

from ott_api.health.health_repository import HealthRepository

ComponentStatus = Literal["ok"]


@dataclass(frozen=True)
class HealthReport:
    status: ComponentStatus
    database: ComponentStatus


class HealthService:
    def __init__(self, repository: HealthRepository) -> None:
        self._repository = repository

    def check(self) -> HealthReport:
        """Raises ServiceUnavailableError when the database cannot be queried."""
        self._repository.ping()
        return HealthReport(status="ok", database="ok")
