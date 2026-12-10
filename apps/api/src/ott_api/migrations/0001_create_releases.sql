-- Releases catalogue (docs/requirements.md data model; D2, D3, D4, A1).
CREATE TABLE releases (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
    description TEXT NOT NULL CHECK (length(description) BETWEEN 1 AND 2000),
    release_date TEXT NOT NULL CHECK (release_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    poster_url TEXT NULL CHECK (poster_url IS NULL OR poster_url LIKE 'https://%'),
    type TEXT NOT NULL CHECK (type IN ('movie', 'documentary', 'show')),
    platform TEXT NOT NULL CHECK (platform IN ('netflix', 'jiohotstar', 'sonyliv')),
    UNIQUE (title, platform, release_date)
);

-- Genres live in a join table so the genre filter (FR-5) is an indexed lookup.
CREATE TABLE release_genres (
    release_id INTEGER NOT NULL REFERENCES releases (id) ON DELETE CASCADE,
    genre TEXT NOT NULL,
    PRIMARY KEY (release_id, genre)
);

-- Window filter and default date sort with a stable id tiebreaker (FR-2, FR-7).
CREATE INDEX idx_releases_date_id ON releases (release_date, id);
-- Platform filter combined with date ordering (FR-3).
CREATE INDEX idx_releases_platform_date ON releases (platform, release_date);
-- Genre filter (FR-5).
CREATE INDEX idx_release_genres_genre ON release_genres (genre, release_id);
