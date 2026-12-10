"""Domain exceptions raised by services and mapped to HTTP codes in one place."""

from collections.abc import Mapping, Sequence


class DomainError(Exception):
    """Base class for expected, translatable failures."""

    def __init__(
        self, message: str, details: Mapping[str, object] | Sequence[object] | None = None
    ) -> None:
        super().__init__(message)
        self.message = message
        self.details = details


class NotFoundError(DomainError):
    """A requested resource does not exist."""


class ServiceUnavailableError(DomainError):
    """A dependency such as the database cannot be reached."""
