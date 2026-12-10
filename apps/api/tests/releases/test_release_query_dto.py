import pytest
from pydantic import ValidationError

from ott_api.releases.release_query_dto import ReleaseListQuery


def test_defaults() -> None:
    request = ReleaseListQuery.model_validate({}).to_request()

    assert request.platforms == ()
    assert request.types == ()
    assert request.genres == ()
    assert request.search is None
    assert request.sort == "releaseDate"
    assert request.page == 1
    assert request.page_size == 20
    assert request.ids == ()


def test_accepts_repeated_values_and_trims_search() -> None:
    query = ReleaseListQuery.model_validate(
        {"platform": ["netflix", "sonyliv"], "genre": ["Drama"], "q": "  monsoon ", "pageSize": 5}
    )

    request = query.to_request()
    assert request.platforms == ("netflix", "sonyliv")
    assert request.search == "monsoon"
    assert request.page_size == 5


def test_removes_duplicate_filter_values() -> None:
    request = ReleaseListQuery.model_validate({"type": ["show", "show"]}).to_request()

    assert request.types == ("show",)


def test_accepts_repeated_ids_and_removes_duplicates() -> None:
    request = ReleaseListQuery.model_validate({"id": [40, 12, 40]}).to_request()

    assert request.ids == (40, 12)


def test_accepts_the_maximum_number_of_ids() -> None:
    request = ReleaseListQuery.model_validate({"id": list(range(1, 101))}).to_request()

    assert len(request.ids) == 100


@pytest.mark.parametrize(
    ("params", "field"),
    [
        ({"platform": ["primevideo"]}, "platform"),
        ({"type": ["sports"]}, "type"),
        ({"genre": ["Cooking"]}, "genre"),
        ({"sort": "popularity"}, "sort"),
        ({"page": 0}, "page"),
        ({"pageSize": 0}, "pageSize"),
        ({"pageSize": 101}, "pageSize"),
        ({"q": "x" * 101}, "q"),
        ({"q": "   "}, "q"),
        ({"id": ["abc"]}, "id"),
        ({"id": [0]}, "id"),
        ({"id": list(range(1, 102))}, "id"),
    ],
)
def test_rejects_invalid_value(params: dict[str, object], field: str) -> None:
    with pytest.raises(ValidationError) as error:
        ReleaseListQuery.model_validate(params)

    assert field in str(error.value)


@pytest.mark.parametrize("name", ["limit", "page_size"])
def test_rejects_unknown_parameter(name: str) -> None:
    with pytest.raises(ValidationError) as error:
        ReleaseListQuery.model_validate({name: 5})

    assert name in str(error.value)
