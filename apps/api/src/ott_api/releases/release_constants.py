"""Fixed vocabularies and limits for releases (docs/requirements.md D2, D4, A3)."""

from typing import Final, Literal, TypeGuard, get_args

Platform = Literal["netflix", "jiohotstar", "sonyliv"]
ReleaseType = Literal["movie", "documentary", "show"]
Genre = Literal[
    "Action",
    "Adventure",
    "Animation",
    "Biography",
    "Comedy",
    "Crime",
    "Drama",
    "Family",
    "Fantasy",
    "History",
    "Horror",
    "Music",
    "Mystery",
    "Reality",
    "Romance",
    "Sci-Fi",
    "Sport",
    "Thriller",
    "War",
]

PLATFORMS: Final[tuple[Platform, ...]] = get_args(Platform)
RELEASE_TYPES: Final[tuple[ReleaseType, ...]] = get_args(ReleaseType)
GENRES: Final[tuple[Genre, ...]] = get_args(Genre)

TITLE_MAX_LENGTH: Final = 200
DESCRIPTION_MAX_LENGTH: Final = 2000
# The rolling window (A4) and the largest seed offset share one length so seed
# data always lands inside the window.
ROLLING_WINDOW_DAYS: Final = 365
MAX_RELEASE_OFFSET_DAYS: Final = ROLLING_WINDOW_DAYS
SEARCH_MAX_LENGTH: Final = 100
# Upper bound for the repeatable `id` filter; the web app's lists hold far fewer.
MAX_ID_FILTER: Final = 100
ISO_DATE_PATTERN: Final = r"^\d{4}-\d{2}-\d{2}$"
REQUIRED_POSTER_SCHEME: Final = "https"


def is_platform(value: str) -> TypeGuard[Platform]:
    return value in PLATFORMS


def is_release_type(value: str) -> TypeGuard[ReleaseType]:
    return value in RELEASE_TYPES


def is_genre(value: str) -> TypeGuard[Genre]:
    return value in GENRES
