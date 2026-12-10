from ott_api.releases.release_criteria import DEFAULT_SORT, ORDER_BY_CLAUSES, SORT_OPTIONS


def test_every_sort_option_has_a_clause_ending_in_the_id_tiebreaker() -> None:
    assert set(ORDER_BY_CLAUSES) == set(SORT_OPTIONS)
    assert all(clause.endswith("r.id ASC") for clause in ORDER_BY_CLAUSES.values())


def test_default_sort_is_release_date_ascending() -> None:
    assert DEFAULT_SORT == "releaseDate"
