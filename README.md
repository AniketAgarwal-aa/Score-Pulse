# ScorePulse — Global Sports Intelligence & Interactive Sports Universe

> **Every Sport. Every Moment. Every Insight.**

**ScorePulse v3.0** is an interconnected, **100% two-dimensional (zero 3D)** global sports intelligence platform, live multi-sport scoreboard, global rankings explorer, 2D sports atlas, 2D interactive game arena, quantitative modeling studio, and DBMS/DSA engineering laboratory. Originally built from academic **DSA, DAA, and DBMS** coursework, it preserves all foundational requirements while expanding into a production-grade Next.js 15 + TypeScript + SQLite/SQL ecosystem.

---

## Interconnected Modules

1. **Pulse Live (`Live Scoreboard`)**: Multi-sport scoreboard across a **32-sport taxonomy** with strict provenance badges (`VERIFIED API` vs `SIM SANDBOX`), spoiler-free score shield, IST/UTC timezone switcher, watchlist pinning, Dark/AMOLED/Light theme cycling, live ticker, and Broadcast Match Center modal.
2. **Pulse Rankings (`World Rankings`)**: Official governing-body rankings paired with ScorePulse analytical Elo ratings, movement deltas, L5 form badges, and 6-period SVG sparklines.
3. **Pulse World (`2D Cartographic Atlas & Time Machine`)**: Pure 2D flat SVG world map of iconic global & Indian stadiums (Chennai, Mumbai, Kolkata, Ahmedabad, Bhubaneswar, London, Madrid, Turin, Abu Dhabi, Melbourne, Boston, LA, Singapore, Seoul), live **Dijkstra Shortest Venue Travel Route** overlay, **India Sports Intelligence Spotlight** (IPL, WPL, PKL, ISL, Chess, FIH Hockey, Kho Kho), and **Historical Sports Time Machine** (1983–2024 verified milestones).
4. **Pulse Arena (`2D Interactive Sports Games`)**: Four playable 2D games + simulation sandbox strictly separated from real-world live data:
   - **2D Penalty Shootout** (interactive SVG goal zones + goalkeeper AI)
   - **Cricket Super-Over Chase Strategy** (powered by ScorePulse's deterministic Cricket delivery engine)
   - **Cross-Sport Elo Rank Order Challenge**
   - **2D Knockout Tournament Architect** (Elo-weighted bracket simulator)
5. **Pulse Analytics (`Quantitative Predictor`)**:
   - **Authentic Mark Glickman Glicko-2** (2012 specification with Illinois iterative volatility root-finding, verified against Glickman's canonical worked example in Vitest)
   - **Independent Poisson Football Scoreline Matrix** (6×6 2D probability heatmap + expected goals λ)
   - **Elo + 1,000-Trial Monte Carlo What-If Simulator** + Brier Score & Log Loss evaluator
6. **Pulse AI (`Tool-Grounded Assistant`)**: Multilingual (**English & Hinglish**) sports intelligence assistant (`/api/ai`) backed by deterministic local datasets and mathematical engines—never fabricates live scores—with optional server-side Gemini API upgrade and saved Google AI Studio prompt/eval specifications (`ai/PROMPTS_AND_EVALS.md`).
7. **Pulse Lab (`DBMS & DSA/DAA Laboratory`)**:
   - **6 Instrumented Data Structures & Algorithms**: Prefix Trie + Levenshtein Fuzzy Fallback (`O(L+K)`), Binary Min/Max Heap Top-K (`O(N log K)`), Segment Tree Range Telemetry (`O(log N)`), Dijkstra Venue Router (`O((V+E) log V)`), Iterative PageRank (`d=0.85`), Disjoint-Set Union (`O(α(N))`), and `O(1)` Doubly-Linked List LRU Cache.
   - **3NF Relational DBMS**: 10 normalized tables, 6 B-Tree indexes, 3 analytical SQL views (`DENSE_RANK()` window functions), 2 automatic triggers, safe read-only SQL Workbench, and verified backup/restore suite (`db/backup_restore_test.py`).
   - **Honest Public Coverage Directory**: Transparently distinguishes which of the 32 sports have verified public live API feeds vs dedicated scoring engines vs historical archives.

---

## Repeatable Verification & Acceptance

```bash
# Install dependencies
npm install

# Run full acceptance suite:
# TypeScript strict check + Vitest unit/math/DSA tests + SQLite 3NF seed + DBMS backup/restore check + Next.js production build
npm run accept

# Start local development server
npm run dev
```

---

## External Data Providers & Licensing

See [`src/lib/providers/registry.ts`](src/lib/providers/registry.ts) and [`SECURITY.md`](SECURITY.md) for full provider metadata, rate limits, circuit breakers, and non-commercial attribution rules (ESPN Public API, Jolpica F1, Lichess Open API, OpenLigaDB, Cricsheet, StatsBomb Open Data).

---

## Author & License

**Aniket Agarwal** — B.Tech CSE, SRM Institute of Science and Technology · Licensed under the [MIT License](LICENSE).
