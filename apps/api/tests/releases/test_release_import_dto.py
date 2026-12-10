from datetime import date

import pytest
from pydantic import ValidationError

from ott_api.releases.release_import_dto import ReleaseImportDto
from tests.releases.release_rows import row_without, valid_row


def validation_text(row: dict[str, object]) -> str:
    with pytest.raises(ValidationError) as error:
        ReleaseImportDto.model_validate(row)
    return str(error.value)


def test_accepts_valid_row() -> None:
    dto = ReleaseImportDto.model_validate(valid_row())

    assert dto.release_date == date(2027, 3, 14)


def test_accepts_row_without_poster() -> None:
    dto = ReleaseImportDto.model_validate(row_without("posterUrl"))

    assert dto.poster_url is None


@pytest.mark.parametrize("field", ["title", "description", "genres", "type", "platform"])
def test_rejects_missing_required_field(field: str) -> None:
    assert field in validation_text(row_without(field))


def test_rejects_unknown_field() -> None:
    assert "trailerUrl" in validation_text(valid_row(trailerUrl="https://x.test/t"))


@pytest.mark.parametrize(
    ("field", "value"),
    [("title", ""), ("title", "t" * 201), ("description", ""), ("description", "d" * 2001)],
)
def test_rejects_text_outside_length_limits(field: str, value: str) -> None:
    assert field in validation_text(valid_row(**{field: value}))


def test_rejects_both_date_fields() -> None:
    text = validation_text(valid_row(releaseOffsetDays=10))

    assert "releaseDate" in text
    assert "releaseOffsetDays" in text


def test_rejects_missing_date_fields() -> None:
    text = validation_text(row_without("releaseDate"))

    assert "releaseDate" in text
    assert "releaseOffsetDays" in text


@pytest.mark.parametrize("value", ["2027-03-14T10:00:00Z", "2027-03", "2027-02-30", 20270314])
def test_rejects_invalid_release_date(value: object) -> None:
    assert "releaseDate" in validation_text(valid_row(releaseDate=value))


@pytest.mark.parametrize("value", [-1, 366, "45", True])
def test_rejects_invalid_offset(value: object) -> None:
    row = row_without("releaseDate", releaseOffsetDays=value)

    assert "releaseOffsetDays" in validation_text(row)


@pytest.mark.parametrize("value", [0, 365])
def test_accepts_offset_at_window_edges(value: int) -> None:
    dto = ReleaseImportDto.model_validate(row_without("releaseDate", releaseOffsetDays=value))

    assert dto.release_offset_days == value


@pytest.mark.parametrize("value", ["http://images.example/p.jpg", "not a url"])
def test_rejects_non_https_poster(value: str) -> None:
    assert "posterUrl" in validation_text(valid_row(posterUrl=value))


def test_rejects_unknown_platform_listing_allowed_values() -> None:
    text = validation_text(valid_row(platform="primevideo"))

    assert "platform" in text
    assert all(name in text for name in ("netflix", "jiohotstar", "sonyliv"))


def test_rejects_sports_type_listing_allowed_values() -> None:
    text = validation_text(valid_row(type="sports"))

    assert all(name in text for name in ("movie", "documentary", "show"))


def test_rejects_unknown_genre() -> None:
    assert "genres" in validation_text(valid_row(genres=["Drama", "Cooking"]))


def test_rejects_empty_or_repeated_genres() -> None:
    assert "genres" in validation_text(valid_row(genres=[]))
    assert "genres" in validation_text(valid_row(genres=["Drama", "Drama"]))
