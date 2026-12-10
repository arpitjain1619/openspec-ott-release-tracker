"""Builders for raw import rows used across release tests."""


def valid_row(**overrides: object) -> dict[str, object]:
    row: dict[str, object] = {
        "title": "Example Film",
        "description": "A test release.",
        "releaseDate": "2027-03-14",
        "posterUrl": "https://images.example/poster.jpg",
        "genres": ["Drama"],
        "type": "movie",
        "platform": "netflix",
    }
    row.update(overrides)
    return row


def row_without(field: str, **overrides: object) -> dict[str, object]:
    row = valid_row(**overrides)
    del row[field]
    return row
