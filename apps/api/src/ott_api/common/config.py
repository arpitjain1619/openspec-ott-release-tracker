"""Validated application settings loaded from environment variables."""

from typing import Annotated, Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

LogLevel = Literal["DEBUG", "INFO", "WARNING", "ERROR"]

ENV_PREFIX = "OTT_"
ENV_FILE = ".env"
DEFAULT_DATABASE_PATH = "data/ott.sqlite"
DEFAULT_LOG_LEVEL: LogLevel = "INFO"


class DatabaseSettings(BaseSettings):
    """Settings needed by every process that touches the database, including CLIs."""

    model_config = SettingsConfigDict(
        env_prefix=ENV_PREFIX, env_file=ENV_FILE, extra="ignore", frozen=True
    )

    database_path: str = Field(default=DEFAULT_DATABASE_PATH, min_length=1)


class ApiSettings(DatabaseSettings):
    """Settings for the HTTP API process."""

    cors_origins: Annotated[tuple[str, ...], NoDecode] = Field(min_length=1)
    log_level: LogLevel = DEFAULT_LOG_LEVEL

    @field_validator("cors_origins", mode="before")
    @classmethod
    def split_comma_separated(cls, value: object) -> object:
        # Env vars arrive as one comma-separated string; empty entries are dropped
        # so that an empty variable fails the min_length check instead of passing.
        if not isinstance(value, str):
            return value
        return tuple(origin.strip() for origin in value.split(",") if origin.strip())

    @field_validator("cors_origins")
    @classmethod
    def reject_wildcard(cls, value: tuple[str, ...]) -> tuple[str, ...]:
        if "*" in value:
            raise ValueError("wildcard origin '*' is not allowed; list origins explicitly")
        return value
