"""The single error response body shared by every endpoint."""

from pydantic import BaseModel, ConfigDict, JsonValue
from pydantic.alias_generators import to_camel


class ErrorResponse(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel, populate_by_name=True, frozen=True, extra="forbid"
    )

    status_code: int
    error: str
    message: str
    details: list[JsonValue] | dict[str, JsonValue] | None = None
