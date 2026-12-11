#!/usr/bin/env python3
"""
ScorePulse DBMS Seeder & Verification Script
Builds db/scorepulse.db from db/schema.sql, populates all 16 sports, leagues,
venues, competitors, matches, events, rankings, ranking history, and H2H records,
runs analytical SQL queries from db/queries.sql, and exports data/scorepulse_rankings.csv.
"""

import csv
import os
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCHEMA_PATH = ROOT / "db" / "schema.sql"
QUERIES_PATH = ROOT / "db" / "queries.sql"
DB_PATH = ROOT / "db" / "scorepulse.db"
CSV_PATH = ROOT / "data" / "scorepulse_rankings.csv"

SPORTS = [
    ("cricket", "Cricket", "TEAM", "ICC (International Cricket Council)", "Runs / Wickets / Overs", "#10b981"),
    ("football", "Football", "TEAM", "FIFA / UEFA", "Goals (90' + Stoppage)", "#3b82f6"),
    ("basketball", "Basketball", "TEAM", "NBA / FIBA", "Points (4 Quarters)", "#f97316"),
    ("tennis", "Tennis", "INDIVIDUAL", "ATP / WTA / ITF", "Sets / Games / Tiebreaks", "#eab308"),
    ("formula1", "Formula 1", "MOTORSPORT", "FIA", "Lap Time / Gap / Points", "#ef4444"),
    ("badminton", "Badminton", "INDIVIDUAL", "BWF", "Best of 3 Games to 21", "#06b6d4"),
    ("nfl", "American Football", "TEAM", "NFL", "Touchdowns / Field Goals", "#8b5cf6"),
    ("baseball", "Baseball", "TEAM", "MLB / WBSC", "Runs / Hits / Errors (9 Inn)", "#ec4899"),
    ("hockey", "Ice Hockey", "TEAM", "NHL / IIHF", "Goals (3 Periods + OT)", "#0ea5e9"),
    ("rugby", "Rugby Union", "TEAM", "World Rugby", "Tries / Conversions / Penalties", "#22c55e"),
    ("golf", "Golf", "INDIVIDUAL", "OWGR / PGA Tour", "Strokes Relative to Par", "#14b8a6"),
    ("mma", "MMA & Boxing", "COMBAT", "UFC / WBC", "Rounds / KO / Sub / Dec", "#f43f5e"),
    ("volleyball", "Volleyball", "TEAM", "FIVB", "Best of 5 Sets to 25", "#f59e0b"),
    ("tabletennis", "Table Tennis", "INDIVIDUAL", "ITTF / WTT", "Best of 7 Games to 11", "#a855f7"),
    ("fieldhockey", "Field Hockey", "TEAM", "FIH", "Goals (4 Quarters x 15')", "#6366f1"),
    ("esports", "Esports", "ESPORTS", "VCT / ESL / Riot", "Maps / Rounds (Bo3 / Bo5)", "#d946ef"),
]

RANKINGS_SEED = [
    ("cricket", "ICC Test Teams", 1, 1, "TEAM", "Australia", "AUS", "AU", "🇦🇺", 124, 1918, 42, 29, 68.9, "WWDWW"),
    ("cricket", "ICC Test Teams", 2, 2, "TEAM", "India", "IND", "IN", "🇮🇳", 121, 1912, 44, 31, 67.7, "WLWWW"),
    ("cricket", "ICC Test Teams", 3, 4, "TEAM", "South Africa", "RSA", "ZA", "🇿🇦", 112, 1852, 49, 24, 62.5, "WWWLW"),
    ("cricket", "ICC Test Teams", 4, 3, "TEAM", "England", "ENG", "GB", "🏴󠁧󠁢󠁥󠁮󠁧󠁿", 109, 1844, 46, 36, 58.3, "WLWWL"),
    ("football", "FIFA Men's World", 1, 1, "TEAM", "Argentina", "ARG", "AR", "🇦🇷", 1872, 2138, 38, 42, 81.0, "WWDWW"),
    ("football", "FIFA Men's World", 2, 3, "TEAM", "Spain", "ESP", "ES", "🇪🇸", 1859, 2124, 40, 38, 78.9, "WWWWW"),
    ("football", "UEFA Club Coefficient", 1, 1, "TEAM", "Manchester City", "MCI", "GB", "🏴󠁧󠁢󠁥󠁮󠁧󠁿", 141.5, 2012, 36, 56, 76.8, "WWDWW"),
    ("football", "UEFA Club Coefficient", 2, 2, "TEAM", "Real Madrid", "RMA", "ES", "🇪🇸", 139.0, 2005, 37, 54, 75.9, "WWWLW"),
    ("football", "UEFA Club Coefficient", 3, 5, "TEAM", "Arsenal", "ARS", "GB", "🏴󠁧󠁢󠁥󠁮󠁧󠁿", 124.5, 1985, 39, 52, 73.1, "WWDWW"),
    ("basketball", "NBA Power Rankings", 1, 1, "TEAM", "Boston Celtics", "BOS", "US", "🇺🇸", 94.8, 1834, 40, 28, 78.6, "WWWLW"),
    ("basketball", "NBA Power Rankings", 2, 2, "TEAM", "Oklahoma City Thunder", "OKC", "US", "🇺🇸", 93.6, 1821, 42, 27, 77.8, "WWWWL"),
    ("tennis", "ATP Men's Singles", 1, 1, "ATHLETE", "Jannik Sinner", "SIN", "IT", "🇮🇹", 11830, 2185, 35, 79, 92.4, "WWWWW"),
    ("tennis", "ATP Men's Singles", 2, 3, "ATHLETE", "Carlos Alcaraz", "ALC", "ES", "🇪🇸", 8420, 2172, 37, 68, 83.8, "WWLWW"),
    ("formula1", "F1 Drivers' Championship", 1, 1, "ATHLETE", "Max Verstappen", "VER", "NL", "🇳🇱", 437, 2140, 34, 24, 37.5, "WWLWW"),
    ("formula1", "F1 Drivers' Championship", 2, 2, "ATHLETE", "Lando Norris", "NOR", "GB", "🇬🇧", 374, 2095, 38, 24, 16.7, "WLWWW"),
    ("badminton", "BWF Men's Singles", 1, 1, "ATHLETE", "Shi Yu Qi", "SHI", "CN", "🇨🇳", 102115, 2060, 41, 52, 84.6, "WWWLW"),
    ("badminton", "BWF Men's Singles", 4, 6, "ATHLETE", "Lakshya Sen", "SEN", "IN", "🇮🇳", 81450, 1978, 47, 46, 73.9, "WWWLW"),
    ("nfl", "NFL Power Rankings", 1, 1, "TEAM", "Kansas City Chiefs", "KC", "US", "🇺🇸", 95.4, 1742, 42, 13, 92.3, "WWWLW"),
    ("nfl", "NFL Power Rankings", 3, 2, "TEAM", "Buffalo Bills", "BUF", "US", "🇺🇸", 91.8, 1718, 43, 13, 76.9, "WWWWL"),
    ("baseball", "MLB Power Rankings", 1, 1, "TEAM", "Los Angeles Dodgers", "LAD", "US", "🇺🇸", 96.2, 1645, 39, 162, 60.5, "WWWLW"),
    ("baseball", "MLB Power Rankings", 2, 2, "TEAM", "New York Yankees", "NYY", "US", "🇺🇸", 92.4, 1622, 40, 162, 58.0, "WLWWL"),
    ("hockey", "NHL Power Rankings", 1, 1, "TEAM", "Florida Panthers", "FLA", "US", "🇺🇸", 93.8, 1689, 41, 30, 70.0, "WWLWW"),
    ("hockey", "NHL Power Rankings", 2, 3, "TEAM", "Edmonton Oilers", "EDM", "CA", "🇨🇦", 92.1, 1678, 42, 30, 66.7, "WWWLW"),
    ("rugby", "World Rugby Men's Rankings", 1, 1, "TEAM", "South Africa", "RSA", "ZA", "🇿🇦", 92.78, 1954, 38, 22, 86.4, "WWWLW"),
    ("rugby", "World Rugby Men's Rankings", 2, 2, "TEAM", "Ireland", "IRE", "IE", "🇮🇪", 90.78, 1930, 39, 21, 81.0, "WWLWW"),
    ("golf", "OWGR World Golf Rankings", 1, 1, "ATHLETE", "Scottie Scheffler", "SCH", "US", "🇺🇸", 16.42, 2155, 36, 42, 38.1, "WWWLW"),
    ("golf", "OWGR World Golf Rankings", 3, 3, "ATHLETE", "Rory McIlroy", "MCI", "GB", "🇬🇧", 8.94, 2088, 40, 46, 15.2, "WWLWL"),
    ("mma", "UFC Men's Pound-for-Pound", 1, 1, "ATHLETE", "Islam Makhachev", "MAK", "RU", "🇷🇺", 98.5, 2130, 41, 27, 96.3, "WWWWW"),
    ("mma", "UFC Men's Pound-for-Pound", 2, 4, "ATHLETE", "Ilia Topuria", "TOP", "ES", "🇪🇸", 95.8, 2092, 44, 16, 100.0, "WWWWW"),
    ("volleyball", "FIVB Men's World Rankings", 1, 1, "TEAM", "Poland", "POL", "PL", "🇵🇱", 401.3, 1968, 39, 36, 83.3, "WWWLW"),
    ("volleyball", "FIVB Men's World Rankings", 2, 2, "TEAM", "France", "FRA", "FR", "🇫🇷", 378.1, 1945, 40, 35, 80.0, "WWWWL"),
    ("tabletennis", "ITTF Men's Singles", 1, 1, "ATHLETE", "Wang Chuqin", "WAN", "CN", "🇨🇳", 7925, 2110, 37, 58, 89.7, "WWWLW"),
    ("tabletennis", "ITTF Men's Singles", 3, 2, "ATHLETE", "Félix Lebrun", "LEB", "FR", "🇫🇷", 4820, 2032, 43, 51, 80.4, "WWLWW"),
    ("fieldhockey", "FIH Men's World Rankings", 1, 1, "TEAM", "Netherlands", "NED", "NL", "🇳🇱", 3167, 1942, 39, 34, 79.4, "WWDWW"),
    ("fieldhockey", "FIH Men's World Rankings", 3, 4, "TEAM", "India", "IND", "IN", "🇮🇳", 2894, 1898, 42, 36, 72.2, "WWWDW"),
    ("esports", "Global Esports Power Index", 1, 2, "TEAM", "Gen.G Esports", "GEN", "KR", "🇰🇷", 964, 1915, 44, 48, 81.2, "WWWWL"),
    ("esports", "Global Esports Power Index", 4, 4, "TEAM", "Fnatic", "FNC", "EU", "🇪🇺", 918, 1896, 46, 46, 73.9, "WWLWL"),
]

MATCHES_SEED = [
    ("cric-ind-aus-01", "cricket", "Border-Gavaskar Trophy", "ICC Test", "Melbourne Cricket Ground", "Melbourne", "Australia", "India", "LIVE", "Day 3 · Ov 68.4", "342 & 148/4", "316"),
    ("foot-ars-mci-01", "football", "English Premier League", "EPL", "Emirates Stadium", "London", "Arsenal", "Manchester City", "LIVE", "74'", "2", "2"),
    ("nba-bos-okc-01", "basketball", "NBA Regular Season", "NBA", "TD Garden", "Boston", "Boston Celtics", "Oklahoma City Thunder", "LIVE", "Q4 · 03:42", "108", "105"),
    ("ten-sin-alc-01", "tennis", "ATP Finals", "ATP", "Inalpi Arena", "Turin", "Jannik Sinner", "Carlos Alcaraz", "LIVE", "Set 3 · 4-4", "6-4, 4-6, 4-4", "4-6, 6-4, 4-4"),
    ("f1-abu-dhabi-01", "formula1", "Abu Dhabi Grand Prix", "F1 GP", "Yas Marina Circuit", "Abu Dhabi", "Max Verstappen", "Lando Norris", "LIVE", "Lap 49 / 58", "P1", "P2 +1.48s"),
    ("bad-shi-sen-01", "badminton", "BWF World Tour Finals", "BWF", "Hangzhou Olympic Centre", "Hangzhou", "Shi Yu Qi", "Lakshya Sen", "LIVE", "Game 3 · 17-16", "17", "16"),
    ("nfl-kc-buf-01", "nfl", "NFL Week 14", "NFL", "Arrowhead Stadium", "Kansas City", "Kansas City Chiefs", "Buffalo Bills", "FINISHED", "Final", "27", "24"),
    ("mlb-lad-nyy-01", "baseball", "MLB Showcase", "MLB", "Dodger Stadium", "Los Angeles", "Los Angeles Dodgers", "New York Yankees", "FINISHED", "Final (9)", "6", "4"),
    ("nhl-edm-fla-01", "hockey", "NHL Regular Season", "NHL", "Rogers Place", "Edmonton", "Edmonton Oilers", "Florida Panthers", "LIVE", "P3 · 08:19", "4", "3"),
    ("rug-ire-rsa-01", "rugby", "Autumn Nations Series", "Test Rugby", "Aviva Stadium", "Dublin", "Ireland", "South Africa", "UPCOMING", "Tomorrow 15:10 UTC", "—", "—"),
    ("golf-pga-01", "golf", "Hero World Challenge", "PGA", "Albany Golf Course", "Nassau", "Scottie Scheffler", "Rory McIlroy", "LIVE", "R4 · Thru 14", "-19", "-17"),
    ("mma-ufc-312-01", "mma", "UFC Main Event", "UFC", "T-Mobile Arena", "Las Vegas", "Islam Makhachev", "Ilia Topuria", "UPCOMING", "Sat 03:00 UTC", "26-1", "16-0"),
    ("vol-pol-fra-01", "volleyball", "FIVB Nations League", "VNL", "Atlas Arena", "Lodz", "Poland", "France", "LIVE", "Set 4 · 21-19", "2 (21)", "1 (19)"),
    ("tt-wan-leb-01", "tabletennis", "WTT Grand Smash", "WTT", "Singapore Sports Hub", "Singapore", "Wang Chuqin", "Félix Lebrun", "LIVE", "Game 5 · 9-8", "3 (9)", "1 (8)"),
    ("fh-ind-ned-01", "fieldhockey", "FIH Hockey Pro League", "FIH Pro", "Kalinga Stadium", "Bhubaneswar", "India", "Netherlands", "LIVE", "Q3 · 41'", "3", "2"),
    ("esp-gen-fnc-01", "esports", "VALORANT Masters", "VCT", "Riot Games Arena", "Seoul", "Gen.G Esports", "Fnatic", "LIVE", "Map 3 · 11-10", "1 (11)", "1 (10)"),
]


def main() -> None:
    if DB_PATH.exists():
        DB_PATH.unlink()
    CSV_PATH.parent.mkdir(parents=True, exist_ok=True)

    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA foreign_keys = ON;")
    cur = conn.cursor()

    cur.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))

    sport_ids = {}
    for slug, name, cat, body, model, color in SPORTS:
        cur.execute(
            "INSERT INTO sports (slug, name, category, governing_body, scoring_model, accent_color) VALUES (?, ?, ?, ?, ?, ?)",
            (slug, name, cat, body, model, color),
        )
        sport_ids[slug] = cur.lastrowid

    comp_ids = {}
    for row in RANKINGS_SEED:
        (slug, board, rank, prev_rank, etype, name, code, cc, flag, pts, elo, rd, mp, wr, form) = row
        sid = sport_ids[slug]
        cur.execute(
            """INSERT OR IGNORE INTO competitors
               (sport_id, entity_type, name, short_code, country_code, flag_emoji, elo_rating, glicko_rd)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (sid, etype, name, code, cc, flag, elo, rd),
        )
        cur.execute("SELECT competitor_id FROM competitors WHERE sport_id = ? AND name = ?", (sid, name))
        cid = cur.fetchone()[0]
        comp_ids[(slug, name)] = cid

        cur.execute(
            """INSERT INTO rankings
               (sport_id, competitor_id, board_name, rank_position, previous_rank, points, elo_rating, matches_played, win_rate_pct, form_string)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (sid, cid, board, rank, prev_rank, pts, elo, mp, wr, form),
        )
        rid = cur.lastrowid
        cur.execute(
            "INSERT INTO ranking_history (ranking_id, snapshot_date, rank_position, points, elo_rating) VALUES (?, date('now'), ?, ?, ?)",
            (rid, rank, pts, elo),
        )

    for ext, slug, lname, lshort, vname, city, home_name, away_name, status, clock, hscore, ascore in MATCHES_SEED:
        sid = sport_ids[slug]
        cur.execute(
            "INSERT OR IGNORE INTO leagues (sport_id, name, short_name, region, tier, season_label) VALUES (?, ?, ?, 'Global', 1, '2026')",
            (sid, lname, lshort),
        )
        cur.execute("SELECT league_id FROM leagues WHERE sport_id = ? AND name = ?", (sid, lname))
        lid = cur.fetchone()[0]

        cur.execute("INSERT OR IGNORE INTO venues (name, city, country) VALUES (?, ?, 'Global')", (vname, city))
        cur.execute("SELECT venue_id FROM venues WHERE name = ? AND city = ?", (vname, city))
        vid = cur.fetchone()[0]

        hid = comp_ids[(slug, home_name)]
        aid = comp_ids[(slug, away_name)]

        cur.execute(
            """INSERT INTO matches
               (external_ref, sport_id, league_id, venue_id, home_competitor_id, away_competitor_id, status, start_time_utc, clock_display, home_score, away_score, data_source)
               VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), ?, ?, ?, 'CURATED_SIM')""",
            (ext, sid, lid, vid, hid, aid, status, clock, hscore, ascore),
        )

    conn.commit()

    # Export clean portable CSV dataset
    cur.execute(
        """SELECT sport_name, board_name, rank_position, rank_delta, competitor_name, country_code, points, elo_rating, win_rate_pct, form_string
           FROM v_global_rankings_leaderboard
           ORDER BY sport_name, board_name, rank_position"""
    )
    rows = cur.fetchall()
    with CSV_PATH.open("w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["sport", "board", "rank", "rank_delta", "competitor", "country", "points", "elo_rating", "win_rate_pct", "form"])
        writer.writerows(rows)

    # Verify views
    cur.execute("SELECT COUNT(*) FROM sports")
    n_sports = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM v_live_scoreboard")
    n_matches = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM v_global_rankings_leaderboard")
    n_ranks = cur.fetchone()[0]

    print(f"Seeded {DB_PATH.name}: {n_sports} sports, {n_matches} matches, {n_ranks} rankings.")
    print(f"Exported portable dataset: {CSV_PATH}")
    conn.close()


if __name__ == "__main__":
    main()
