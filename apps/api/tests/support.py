"""Test helpers shared across test modules."""

import sqlite3
from dataclasses import dataclass
from datetime import date

from ott_api.common.database import configure_connection
from ott_api.migrations.migration_runner import apply_migrations


@dataclass(frozen=True)
class FixedClock:
    fixed_today: date

    def today(self) -> date:
        return self.fixed_today


def create_migrated_memory_database() -> sqlite3.Connection:
    connection = configure_connection(sqlite3.connect(":memory:"))
    apply_migrations(connection)
    return connection
