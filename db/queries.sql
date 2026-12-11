-- ============================================================================
-- ScorePulse — Analytical SQL Query Pack (DBMS Course Showcase)
-- Demonstrates: CTEs, Window Functions, Joins, Aggregations, Subqueries
-- ============================================================================

-- Q1: Multi-Sport Live Match Priority Queue (Live -> Upcoming -> Finished)
SELECT sport_name, league_short, home_name, home_score, away_score, away_name, clock_display, status
FROM v_live_scoreboard
ORDER BY
    CASE status WHEN 'LIVE' THEN 1 WHEN 'UPCOMING' THEN 2 ELSE 3 END,
    (home_elo + away_elo) DESC;

-- Q2: Top-Ranked #1 Leader in Every Sport Board (Window Function Partitioning)
WITH RankedLeaders AS (
    SELECT
        sport_name,
        board_name,
        competitor_name,
        country_code,
        points,
        elo_rating,
        ROW_NUMBER() OVER (PARTITION BY sport_name, board_name ORDER BY rank_position ASC) AS rn
    FROM v_global_rankings_leaderboard
)
SELECT sport_name, board_name, competitor_name, country_code, points, elo_rating
FROM RankedLeaders
WHERE rn = 1
ORDER BY elo_rating DESC;

-- Q3: Biggest Rank Climbers Across All Sports
SELECT sport_name, board_name, competitor_name, rank_position, rank_delta, points, form_string
FROM v_global_rankings_leaderboard
WHERE rank_delta > 0
ORDER BY rank_delta DESC, elo_rating DESC
LIMIT 15;

-- Q4: Sport Coverage & Competitiveness Summary
SELECT name AS sport, governing_body, league_count, competitor_count, live_matches, total_matches, avg_elo
FROM v_sport_coverage_summary
ORDER BY live_matches DESC, total_matches DESC;

-- Q5: Highest-Rated Elo Matchups Currently Active or Scheduled
SELECT
    sport_name,
    league_short,
    home_name || ' vs ' || away_name AS fixture,
    ROUND((home_elo + away_elo) / 2.0, 1) AS avg_match_elo,
    ROUND(ABS(home_elo - away_elo), 1)    AS elo_gap,
    status
FROM v_live_scoreboard
ORDER BY avg_match_elo DESC
LIMIT 10;
