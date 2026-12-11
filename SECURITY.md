# Security & Data Integrity Policy — ScorePulse

## Security Controls Implemented
- **Server-Side API Keys Only**: Optional `GEMINI_API_KEY` is read strictly in server-side route handlers (`src/app/api/ai/route.ts`) and never exposed to client bundles.
- **Read-Only SQL Workbench**: The in-app DBMS Lab executes strictly bounded, curated read-only query presets over local application state; arbitrary user-submitted SQL is never executed against production storage.
- **Provider Isolation & Circuit Breakers**: External public API calls (`src/app/api/live/route.ts`) enforce a 3.2-second `AbortController` timeout, O(1) LRU caching, and a per-provider circuit breaker (`src/lib/providers/registry.ts`).
- **Strict Provenance Separation**: Verified live API responses (`LIVE_API`) are cleanly distinguished from simulation/sandbox data (`CURATED_SIM`) at both API and UI layers.
- **No Secrets in Git**: `.env*` files are gitignored; zero API keys or private credentials exist in repository history.

## Data Licensing & Attribution
- External public endpoints (ESPN public JSON, Jolpica F1, Lichess Open API, OpenLigaDB, Cricsheet, StatsBomb Open Data) are documented in `src/lib/providers/registry.ts` with non-commercial attribution guidelines.
- No copyrighted team logos or unauthorized broadcast video streams are redistributed; ScorePulse uses Unicode flags, team initials, and original 2D SVG vector graphics.
