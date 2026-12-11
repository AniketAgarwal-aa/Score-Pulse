-- ============================================================================
-- ScorePulse — Normalized 3NF Multi-Sport Relational Database Schema
-- Compatible with SQLite 3.35+ and PostgreSQL 15+
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. Sports Registry
CREATE TABLE IF NOT EXISTS sports (
    sport_id        INTEGER PRIMARY KEY AUTOINCREMENT,
    slug            TEXT NOT NULL UNIQUE,
    name            TEXT NOT NULL UNIQUE,
    category        TEXT NOT NULL CHECK (category IN ('TEAM', 'INDIVIDUAL', 'MOTORSPORT', 'COMBAT', 'ESPORTS')),
    governing_body  TEXT NOT NULL,
    scoring_model   TEXT NOT NULL,
    accent_color    TEXT NOT NULL DEFAULT '#10b981',
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. Leagues & Competitions
CREATE TABLE IF NOT EXISTS leagues (
    league_id        INTEGER PRIMARY KEY AUTOINCREMENT,
    sport_id         INTEGER NOT NULL REFERENCES sports(sport_id) ON DELETE CASCADE,
    name             TEXT NOT NULL,
    short_name       TEXT NOT NULL,
    region           TEXT NOT NULL,
    tier             INTEGER NOT NULL DEFAULT 1 CHECK (tier BETWEEN 1 AND 5),
    season_label     TEXT NOT NULL,
    api_endpoint_key TEXT,
    UNIQUE(sport_id, name)
);

-- 3. Venues / Stadiums / Circuits
CREATE TABLE IF NOT EXISTS venues (
    venue_id     INTEGER PRIMARY KEY AUTOINCREMENT,
    name         TEXT NOT NULL,
    city         TEXT NOT NULL,
    country      TEXT NOT NULL,
    capacity     INTEGER CHECK (capacity IS NULL OR capacity >= 0),
    surface_type TEXT,
    UNIQUE(name, city)
);

-- 4. Competitors (Teams & Individual Athletes)
CREATE TABLE IF NOT EXISTS competitors (
    competitor_id        INTEGER PRIMARY KEY AUTOINCREMENT,
    sport_id             INTEGER NOT NULL REFERENCES sports(sport_id) ON DELETE CASCADE,
    entity_type          TEXT NOT NULL CHECK (entity_type IN ('TEAM', 'ATHLETE')),
    name                 TEXT NOT NULL,
    short_code           TEXT NOT NULL,
    country_code         TEXT NOT NULL,
    flag_emoji           TEXT NOT NULL DEFAULT '🌐',
    elo_rating           REAL NOT NULL DEFAULT 1500.0,
    glicko_rd            REAL NOT NULL DEFAULT 65.0,
    founded_or_debut_yr  INTEGER,
    UNIQUE(sport_id, name)
);

-- 5. Matches & Fixtures (Live, Upcoming, Finished)
CREATE TABLE IF NOT EXISTS matches (
    match_id             INTEGER PRIMARY KEY AUTOINCREMENT,
    external_ref         TEXT UNIQUE,
    sport_id             INTEGER NOT NULL REFERENCES sports(sport_id) ON DELETE CASCADE,
    league_id            INTEGER NOT NULL REFERENCES leagues(league_id) ON DELETE CASCADE,
    venue_id             INTEGER REFERENCES venues(venue_id) ON DELETE SET NULL,
    home_competitor_id   INTEGER NOT NULL REFERENCES competitors(competitor_id),
    away_competitor_id   INTEGER NOT NULL REFERENCES competitors(competitor_id),
    status               TEXT NOT NULL CHECK (status IN ('LIVE', 'UPCOMING', 'FINISHED')),
    start_time_utc       TEXT NOT NULL,
    clock_display        TEXT NOT NULL,
    home_score           TEXT NOT NULL DEFAULT '0',
    away_score           TEXT NOT NULL DEFAULT '0',
    home_subscore        TEXT,
    away_subscore        TEXT,
    data_source          TEXT NOT NULL DEFAULT 'CURATED_SIM' CHECK (data_source IN ('LIVE_API', 'CURATED_SIM')),
    updated_at           TEXT NOT NULL DEFAULT (datetime('now')),
    CHECK (home_competitor_id <> away_competitor_id)
);

-- 6. Play-by-Play Match Events
CREATE TABLE IF NOT EXISTS match_events (
    event_id        INTEGER PRIMARY KEY AUTOINCREMENT,
    match_id        INTEGER NOT NULL REFERENCES matches(match_id) ON DELETE CASCADE,
    competitor_id   INTEGER REFERENCES competitors(competitor_id),
    clock_label     TEXT NOT NULL,
    event_type      TEXT NOT NULL,
    description     TEXT NOT NULL,
    impact_delta    REAL NOT NULL DEFAULT 0.0,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 7. Official & Composite World Rankings
CREATE TABLE IF NOT EXISTS rankings (
    ranking_id      INTEGER PRIMARY KEY AUTOINCREMENT,
    sport_id        INTEGER NOT NULL REFERENCES sports(sport_id) ON DELETE CASCADE,
    competitor_id   INTEGER NOT NULL REFERENCES competitors(competitor_id) ON DELETE CASCADE,
    board_name      TEXT NOT NULL,
    rank_position   INTEGER NOT NULL CHECK (rank_position >= 1),
    previous_rank   INTEGER NOT NULL CHECK (previous_rank >= 1),
    points          REAL NOT NULL CHECK (points >= 0),
    elo_rating      REAL NOT NULL DEFAULT 1500.0,
    matches_played  INTEGER NOT NULL DEFAULT 0 CHECK (matches_played >= 0),
    win_rate_pct    REAL NOT NULL DEFAULT 50.0 CHECK (win_rate_pct BETWEEN 0.0 AND 100.0),
    form_string     TEXT NOT NULL DEFAULT 'WWLWW',
    as_of_date      TEXT NOT NULL DEFAULT (date('now')),
    UNIQUE(sport_id, board_name, competitor_id)
);

-- 8. Historical Ranking Snapshots (Time-Series Audit)
CREATE TABLE IF NOT EXISTS ranking_history (
    history_id      INTEGER PRIMARY KEY AUTOINCREMENT,
    ranking_id      INTEGER NOT NULL REFERENCES rankings(ranking_id) ON DELETE CASCADE,
    snapshot_date   TEXT NOT NULL,
    rank_position   INTEGER NOT NULL,
    points          REAL NOT NULL,
    elo_rating      REAL NOT NULL
);

-- 9. Head-to-Head Historical Rivalries
CREATE TABLE IF NOT EXISTS head_to_head (
    h2h_id               INTEGER PRIMARY KEY AUTOINCREMENT,
    sport_id             INTEGER NOT NULL REFERENCES sports(sport_id) ON DELETE CASCADE,
    competitor_a_id      INTEGER NOT NULL REFERENCES competitors(competitor_id),
    competitor_b_id      INTEGER NOT NULL REFERENCES competitors(competitor_id),
    a_wins               INTEGER NOT NULL DEFAULT 0,
    b_wins               INTEGER NOT NULL DEFAULT 0,
    draws                INTEGER NOT NULL DEFAULT 0,
    last_meeting_date    TEXT,
    last_result_summary  TEXT,
    CHECK (competitor_a_id < competitor_b_id),
    UNIQUE(sport_id, competitor_a_id, competitor_b_id)
);

-- 10. User Watchlists & Pinned Entities
CREATE TABLE IF NOT EXISTS user_watchlists (
    watchlist_id    INTEGER PRIMARY KEY AUTOINCREMENT,
    user_handle     TEXT NOT NULL DEFAULT 'guest',
    entity_type     TEXT NOT NULL CHECK (entity_type IN ('MATCH', 'COMPETITOR', 'SPORT')),
    entity_id       INTEGER NOT NULL,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_handle, entity_type, entity_id)
);

-- ============================================================================
-- B-Tree Performance Indexes
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_matches_sport_status     ON matches(sport_id, status);
CREATE INDEX IF NOT EXISTS idx_matches_start_time       ON matches(start_time_utc DESC);
CREATE INDEX IF NOT EXISTS idx_rankings_board_pos       ON rankings(sport_id, board_name, rank_position);
CREATE INDEX IF NOT EXISTS idx_rankings_elo             ON rankings(elo_rating DESC);
CREATE INDEX IF NOT EXISTS idx_events_match             ON match_events(match_id, event_id DESC);
CREATE INDEX IF NOT EXISTS idx_competitors_sport_elo    ON competitors(sport_id, elo_rating DESC);

-- ============================================================================
-- Analytical SQL Views (Window Functions & Multi-Table Joins)
-- ============================================================================

CREATE VIEW IF NOT EXISTS v_live_scoreboard AS
SELECT
    m.match_id,
    s.slug           AS sport_slug,
    s.name           AS sport_name,
    l.short_name     AS league_short,
    l.name           AS league_name,
    v.name           AS venue_name,
    v.city           AS venue_city,
    hc.name          AS home_name,
    hc.short_code    AS home_code,
    hc.elo_rating    AS home_elo,
    ac.name          AS away_name,
    ac.short_code    AS away_code,
    ac.elo_rating    AS away_elo,
    m.status,
    m.clock_display,
    m.home_score,
    m.away_score,
    m.data_source,
    m.start_time_utc
FROM matches m
JOIN sports s       ON m.sport_id = s.sport_id
JOIN leagues l      ON m.league_id = l.league_id
LEFT JOIN venues v  ON m.venue_id = v.venue_id
JOIN competitors hc ON m.home_competitor_id = hc.competitor_id
JOIN competitors ac ON m.away_competitor_id = ac.competitor_id;

CREATE VIEW IF NOT EXISTS v_global_rankings_leaderboard AS
SELECT
    r.ranking_id,
    s.slug                                                          AS sport_slug,
    s.name                                                          AS sport_name,
    r.board_name,
    r.rank_position,
    (r.previous_rank - r.rank_position)                             AS rank_delta,
    DENSE_RANK() OVER (
        PARTITION BY r.sport_id, r.board_name
        ORDER BY r.points DESC, r.elo_rating DESC
    )                                                               AS computed_rank,
    c.name                                                          AS competitor_name,
    c.short_code,
    c.country_code,
    c.flag_emoji,
    r.points,
    r.elo_rating,
    r.win_rate_pct,
    r.form_string,
    r.as_of_date
FROM rankings r
JOIN sports s      ON r.sport_id = s.sport_id
JOIN competitors c ON r.competitor_id = c.competitor_id;

CREATE VIEW IF NOT EXISTS v_sport_coverage_summary AS
SELECT
    s.sport_id,
    s.slug,
    s.name,
    s.governing_body,
    COUNT(DISTINCT l.league_id)                                     AS league_count,
    COUNT(DISTINCT c.competitor_id)                                 AS competitor_count,
    COUNT(DISTINCT CASE WHEN m.status = 'LIVE' THEN m.match_id END) AS live_matches,
    COUNT(DISTINCT m.match_id)                                      AS total_matches,
    ROUND(AVG(c.elo_rating), 1)                                     AS avg_elo
FROM sports s
LEFT JOIN leagues l     ON s.sport_id = l.sport_id
LEFT JOIN competitors c ON s.sport_id = c.sport_id
LEFT JOIN matches m     ON s.sport_id = m.sport_id
GROUP BY s.sport_id;

-- ============================================================================
-- Triggers for Integrity & Automatic Time-Series Auditing
-- ============================================================================

CREATE TRIGGER IF NOT EXISTS trg_matches_updated_at
AFTER UPDATE OF home_score, away_score, status, clock_display ON matches
FOR EACH ROW
BEGIN
    UPDATE matches SET updated_at = datetime('now') WHERE match_id = NEW.match_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_rankings_audit
AFTER UPDATE OF rank_position, points, elo_rating ON rankings
FOR EACH ROW
BEGIN
    INSERT INTO ranking_history (ranking_id, snapshot_date, rank_position, points, elo_rating)
    VALUES (NEW.ranking_id, date('now'), NEW.rank_position, NEW.points, NEW.elo_rating);
END;
