# ScorePulse — Global Multi-Sport Live Scores, World Rankings & Analytics Platform

**ScorePulse** is a full-stack multi-sport telemetry, live scoreboard, global rankings, and algorithmic matchup-prediction platform covering **16 global sports**. Engineered as a complete production-grade overhaul of a **DBMS & DSA/DAA course project**, it unifies a **3NF relational SQL database**, **instrumented data structures & algorithms** (Prefix Trie, Binary Heap, Elo/Glicko-2 Monte Carlo Predictor), a **hybrid live public API proxy**, and a **broadcast-grade Next.js 15 + TypeScript + Tailwind CSS interface**.

---

## Coverage Across All 16 Global Sports

| Sport | Governing Body | Live Scoreboard & Match Center | Official & Elo Ranking Boards |
|---|---|---|---|
| **Cricket** | ICC | Test, ODI, T20I, IPL | ICC Test Teams, ICC ODI Teams, ICC Men's Batting |
| **Football (Soccer)** | FIFA / UEFA | Premier League (Live ESPN API), UCL, La Liga | FIFA Men's World, UEFA Club Coefficient |
| **Basketball** | NBA / FIBA | NBA (Live ESPN API), EuroLeague | NBA Power Rankings, FIBA World |
| **Tennis** | ATP / WTA / ITF | ATP Finals, WTA 1000, Grand Slams | ATP Men's Singles, WTA Women's Singles |
| **Formula 1** | FIA | Live Grand Prix Lap/Gap/Tyre Telemetry | F1 Drivers' & Constructors' Championships |
| **Badminton** | BWF | BWF World Tour Super 1000 & Finals | BWF Men's & Women's Singles |
| **American Football** | NFL | NFL Live Scoreboard (Live ESPN API) | NFL Power Rankings |
| **Baseball** | MLB / WBSC | MLB Scoreboard (Live ESPN API) | MLB Power Rankings, WBSC World |
| **Ice Hockey** | NHL / IIHF | NHL Scoreboard (Live ESPN API) | NHL Power Rankings, IIHF World |
| **Rugby Union** | World Rugby | Six Nations, Autumn Nations | World Rugby Men's Rankings |
| **Golf** | OWGR / PGA Tour | PGA Tour & Majors Live Strokes | OWGR World Golf Rankings |
| **MMA & Boxing** | UFC / WBC | UFC Main Events & Fight Cards | UFC Men's Pound-for-Pound |
| **Volleyball** | FIVB | FIVB Nations League (VNL) | FIVB Men's World Rankings |
| **Table Tennis** | ITTF / WTT | WTT Grand Smash & Champions | ITTF Men's Singles |
| **Field Hockey** | FIH | FIH Hockey Pro League | FIH Men's World Rankings |
| **Esports** | VCT / ESL / Riot | VALORANT Masters, CS2, LoL | Global Esports Power Index |

---

## Core Engineering Highlights

### 1. Hybrid Multi-Source Live Data Engine (`/api/live`)
Instead of relying on fragile paid APIs that fail when keys expire, ScorePulse uses a **Next.js serverless proxy** that concurrently fetches **ESPN's free public no-key scoreboard endpoints** (Premier League, NBA, NFL, NHL, MLB) with a 3.2-second timeout per feed, normalizes responses into a unified TypeScript schema (`MatchRecord`), and merges them with a curated 16-sport pulse engine + live clock ticker. Every match card displays its provenance badge (`LIVE API` vs `PULSE`).

### 2. Relational DBMS Architecture (`db/schema.sql`, `db/queries.sql`, `db/scorepulse.db`)
- **10 Normalized 3NF Tables**: `sports`, `leagues`, `venues`, `competitors`, `matches`, `match_events`, `rankings`, `ranking_history`, `head_to_head`, `user_watchlists`.
- **Integrity & Constraints**: Foreign-key cascades, `CHECK` constraints (e.g., `home_competitor_id <> away_competitor_id`, `competitor_a_id < competitor_b_id`), and composite `UNIQUE` keys.
- **6 B-Tree Indexes**: Optimized for `(sport_id, status)`, `(sport_id, board_name, rank_position)`, and Elo sorting.
- **3 Analytical SQL Views**: `v_live_scoreboard`, `v_global_rankings_leaderboard` (using `DENSE_RANK() OVER (PARTITION BY ...)`), and `v_sport_coverage_summary`.
- **2 Automatic Triggers**: `trg_matches_updated_at` and `trg_rankings_audit` (writes historical time-series snapshots into `ranking_history` on every ranking update).
- **Portable Dataset**: Includes `db/seed_sqlite.py`, pre-seeded `db/scorepulse.db`, and exported `data/scorepulse_rankings.csv`.

### 3. DSA & DAA Core (`src/lib/dsa/`)
| Module | Data Structure / Algorithm | Complexity | Role in ScorePulse |
|---|---|---|---|
| `src/lib/dsa/trie.ts` | **Instrumented Prefix Trie + Levenshtein Fuzzy Fallback** | `O(L + K)` search | Powers the `⌘K` Command Palette across all 16 sports with live `nodesVisited` & `latencyMs` telemetry |
| `src/lib/dsa/heap.ts` | **Generic Binary Min/Max Heap (Priority Queue)** | `O(N log K)` Top-K | Schedules live matches (`LIVE > UPCOMING > FINISHED`, tie-broken by combined Elo) and extracts global Top-K leaderboards |
| `src/lib/dsa/elo.ts` | **Elo + Glicko-2 RD Attenuation + 1,000-Trial Monte Carlo** | `O(T)` simulation | Computes live win/draw probabilities, expected rating deltas (`+Δ / -Δ`), and simulated outcome distributions |

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Seed SQLite 3NF database & export CSV dataset
npm run db:seed

# 3. Verify DSA core algorithms
node scripts/verify_dsa.ts

# 4. Run development server
npm run dev
```

Open `http://localhost:3000` in your browser. Press `⌘K` (or `Ctrl+K`) anywhere to launch the Trie Command Palette.

---

## Project Structure

```text
Score-Pulse/
├── db/
│   ├── schema.sql               # 10-table 3NF schema, views, indexes, triggers
│   ├── queries.sql              # Analytical SQL queries (CTEs, Window Functions)
│   ├── seed_sqlite.py           # SQLite database builder & CSV exporter
│   └── scorepulse.db            # Pre-seeded SQLite database
├── data/
│   └── scorepulse_rankings.csv  # Portable multi-sport rankings dataset
├── scripts/
│   └── verify_dsa.ts            # Automated verification for Trie, Heap, and Elo
└── src/
    ├── app/
    │   ├── api/live/route.ts    # Hybrid ESPN Public API + fallback proxy
    │   ├── globals.css          # Broadcast telemetry styling
    │   ├── layout.tsx           # Root layout & Google Fonts
    │   └── page.tsx             # Entry point
    ├── components/
    │   ├── ScorePulseApp.tsx    # Unified Scoreboard, Rankings, Ticker & Rail
    │   ├── MatchDetailModal.tsx # Broadcast Match Center (stats, timeline, Elo)
    │   ├── CommandPalette.tsx   # ⌘K Trie-powered instant search
    │   ├── PredictorLab.tsx     # Head-to-Head Elo & Monte Carlo simulator
    │   ├── EngineeringLab.tsx   # 3NF ER Explorer, SQL Workbench & Heap Lab
    │   └── Sparkline.tsx        # SVG ranking trend chart
    ├── data/
    │   ├── sportsCatalog.ts     # All 16 sports definitions
    │   ├── matchesData.ts       # Multi-sport fixtures, stats & events
    │   └── rankingsData.ts      # World rankings & H2H records
    ├── lib/dsa/
    │   ├── trie.ts              # Prefix Trie + Fuzzy Fallback
    │   ├── heap.ts              # Binary Heap Priority Queue & Top-K
    │   └── elo.ts               # Elo + Glicko-2 + Monte Carlo Simulator
    └── types/
        └── sports.ts            # Strict TypeScript domain models
```

---

## Author

**Aniket Agarwal** — B.Tech CSE, SRM Institute of Science and Technology
