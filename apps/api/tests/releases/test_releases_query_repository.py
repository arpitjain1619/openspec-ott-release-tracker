from dataclasses import replace
from datetime import date

import pytest

from ott_api.releases.release_criteria import ReleaseCriteria, ReleaseListRequest, SortOption
from ott_api.releases.releases_query_repository import ReleasesQueryRepository
from tests.releases.catalogue_fixture import (
    DEFAULT_REQUEST,
    create_catalogue_database,
    criteria,
)


@pytest.fixture
def repository() -> ReleasesQueryRepository:
    return ReleasesQueryRepository(create_catalogue_database())


def ids_for(repository: ReleasesQueryRepository, query: ReleaseCriteria) -> list[int]:
    return [release.id for release in repository.find_page(query).releases]


R = DEFAULT_REQUEST


def test_lists_only_releases_inside_the_window(repository: ReleasesQueryRepository) -> None:
    page = repository.find_page(criteria())

    assert [release.id for release in page.releases] == [1, 2, 3, 4, 5, 6]
    assert page.total == 6


@pytest.mark.parametrize(
    ("request_", "expected_ids"),
    [
        (replace(R, platforms=("netflix",)), [1, 4]),
        (replace(R, platforms=("netflix", "sonyliv")), [1, 2, 4, 5]),
        (replace(R, types=("show",)), [3, 5]),
        (replace(R, types=("movie", "documentary")), [1, 2, 4, 6]),
        (replace(R, genres=("Drama",)), [1, 5]),
        (replace(R, genres=("Drama", "Crime")), [1, 3, 5]),
        (replace(R, types=("show",), genres=("Drama", "Crime")), [3, 5]),
        (replace(R, types=("movie",), platforms=("netflix",)), [1]),
        (replace(R, ids=(4, 1, 3)), [1, 3, 4]),
        (replace(R, ids=(1, 999)), [1]),
        (replace(R, ids=(7, 8)), []),
        (replace(R, ids=(1, 2, 4), platforms=("netflix",)), [1, 4]),
    ],
)
def test_filters(
    repository: ReleasesQueryRepository, request_: ReleaseListRequest, expected_ids: list[int]
) -> None:
    assert ids_for(repository, criteria(request_)) == expected_ids


@pytest.mark.parametrize(
    ("search", "expected_ids"),
    [("MONSOON", [1, 2]), ("monsoon", [1, 2]), ("%", [4]), ("50%", [4]), ("_", [5]), ("r_s", [5])],
)
def test_search_is_case_insensitive_and_treats_wildcards_literally(
    repository: ReleasesQueryRepository, search: str, expected_ids: list[int]
) -> None:
    assert ids_for(repository, criteria(replace(R, search=search))) == expected_ids


@pytest.mark.parametrize(
    ("sort", "expected_ids"),
    [
        ("releaseDate", [1, 2, 3, 4, 5, 6]),
        ("-releaseDate", [6, 5, 4, 3, 1, 2]),
        ("title", [4, 6, 3, 2, 1, 5]),
        ("-title", [5, 1, 2, 3, 6, 4]),
    ],
)
def test_sorts_with_id_tiebreaker(
    repository: ReleasesQueryRepository, sort: SortOption, expected_ids: list[int]
) -> None:
    assert ids_for(repository, criteria(sort=sort)) == expected_ids


def test_returns_requested_page_with_full_total(repository: ReleasesQueryRepository) -> None:
    page = repository.find_page(criteria(replace(R, page=2, page_size=2)))

    assert [release.id for release in page.releases] == [3, 4]
    assert page.total == 6


def test_returns_empty_page_past_the_end(repository: ReleasesQueryRepository) -> None:
    page = repository.find_page(criteria(replace(R, page=4, page_size=2)))

    assert page.releases == ()
    assert page.total == 6


def test_returns_empty_result_when_nothing_matches(repository: ReleasesQueryRepository) -> None:
    page = repository.find_page(criteria(replace(R, genres=("War",))))

    assert page.releases == ()
    assert page.total == 0


def test_finds_release_by_id_with_all_fields(repository: ReleasesQueryRepository) -> None:
    release = repository.find_by_id(1)

    assert release is not None
    assert release.title == "Monsoon Letters"
    assert release.description == "Description of Monsoon Letters."
    assert release.release_date == date(2027, 1, 10)
    assert release.poster_url == "https://images.example/15.jpg"
    assert release.genres == ("Drama", "Romance")
    assert release.type == "movie"
    assert release.platform == "netflix"


def test_returns_none_for_unknown_id(repository: ReleasesQueryRepository) -> None:
    assert repository.find_by_id(999) is None


def test_id_filter_counts_only_matching_releases(repository: ReleasesQueryRepository) -> None:
    page = repository.find_page(criteria(replace(R, ids=(2, 3, 7, 999))))

    assert [release.id for release in page.releases] == [2, 3]
    assert page.total == 2
