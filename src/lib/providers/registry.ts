import type { ProviderMetadata } from "@/types/sports";

/**
 * ScorePulse Provider Capability & Licensing Registry
 * Documents every external data provider, rate limits, auth model, and attribution policy.
 */
export const PROVIDER_REGISTRY: ProviderMetadata[] = [
  {
    id: "espn-public",
    name: "ESPN Public Scoreboard API",
    sports: ["football", "basketball", "nfl", "baseball", "hockey", "tennis"],
    dataTypes: ["LIVE_SCORES", "STANDINGS"],
    authRequired: false,
    licenseNote: "Unofficial public JSON endpoints for non-commercial educational/personal display; no commercial redistribution.",
    rateLimitNote: "Polite polling <= 1 req/30s per feed with 3.2s timeout + circuit breaker.",
    expectedLatency: "15–45 seconds",
    attributionRequired: true,
    baseUrl: "https://site.api.espn.com/apis/site/v2/sports",
  },
  {
    id: "jolpica-f1",
    name: "Jolpica F1 (Ergast Community Successor)",
    sports: ["formula1"],
    dataTypes: ["STANDINGS", "HISTORICAL", "TELEMETRY"],
    authRequired: false,
    licenseNote: "Open community F1 dataset; attribution appreciated; subject to fair-use rate limits.",
    rateLimitNote: "Max 4 req/sec, 200 req/hr; cached 10 minutes server-side.",
    expectedLatency: "Post-session / Historical",
    attributionRequired: true,
    baseUrl: "https://api.jolpi.ca/ergast/f1",
  },
  {
    id: "lichess-open",
    name: "Lichess Open API",
    sports: ["chess"],
    dataTypes: ["LIVE_SCORES", "GAMES", "STANDINGS"],
    authRequired: false,
    licenseNote: "Open-source AGPLv3 platform; public TV & broadcast endpoints permit attribution-backed use.",
    rateLimitNote: "Sequential requests; 60s server-side cache.",
    expectedLatency: "Real-time / Near real-time",
    attributionRequired: true,
    baseUrl: "https://lichess.org/api",
  },
  {
    id: "openligadb",
    name: "OpenLigaDB",
    sports: ["football"],
    dataTypes: ["LIVE_SCORES", "STANDINGS", "HISTORICAL"],
    authRequired: false,
    licenseNote: "Community-maintained open football database (Bundesliga & European competitions).",
    rateLimitNote: "Polite caching >= 60s.",
    expectedLatency: "1–3 minutes",
    attributionRequired: true,
    baseUrl: "https://api.openligadb.de",
  },
  {
    id: "cricsheet-open",
    name: "Cricsheet Open Ball-by-Ball Data",
    sports: ["cricket"],
    dataTypes: ["HISTORICAL", "TELEMETRY"],
    authRequired: false,
    licenseNote: "Open ball-by-ball JSON/YAML cricket data with attribution (cricsheet.org).",
    rateLimitNote: "Static archive downloads; no live polling.",
    expectedLatency: "Historical archive",
    attributionRequired: true,
    baseUrl: "https://cricsheet.org",
  },
  {
    id: "statsbomb-open",
    name: "StatsBomb Open Data",
    sports: ["football"],
    dataTypes: ["HISTORICAL", "TELEMETRY"],
    authRequired: false,
    licenseNote: "Free for non-commercial research & education with mandatory StatsBomb attribution.",
    rateLimitNote: "GitHub static JSON dataset.",
    expectedLatency: "Historical archive",
    attributionRequired: true,
    baseUrl: "https://github.com/statsbomb/open-data",
  },
  {
    id: "pulse-sim-sandbox",
    name: "ScorePulse Simulation & Academic Sandbox",
    sports: [
      "cricket", "football", "basketball", "tennis", "formula1", "badminton",
      "kabaddi", "khokho", "chess", "athletics", "fieldhockey", "volleyball",
      "tabletennis", "esports", "rugby", "golf", "mma",
    ],
    dataTypes: ["GAMES", "HISTORICAL"],
    authRequired: false,
    licenseNote: "First-party curated reference & interactive simulation sandbox — strictly labeled SIMULATION_DEMO, never disguised as live.",
    rateLimitNote: "Local / zero-latency",
    expectedLatency: "Instant (Local)",
    attributionRequired: false,
    baseUrl: "local://scorepulse",
  },
];

/**
 * Simple in-memory Circuit Breaker per provider to prevent cascading timeouts.
 */
interface CircuitState {
  failures: number;
  openedUntilMs: number;
  lastError?: string;
  lastSuccessAt?: string;
}

const circuits = new Map<string, CircuitState>();
const FAILURE_THRESHOLD = 3;
const COOLDOWN_MS = 60_000;

export function canAttemptProvider(providerId: string): boolean {
  const st = circuits.get(providerId);
  if (!st) return true;
  if (st.failures >= FAILURE_THRESHOLD && Date.now() < st.openedUntilMs) {
    return false;
  }
  return true;
}

export function recordProviderSuccess(providerId: string): void {
  circuits.set(providerId, {
    failures: 0,
    openedUntilMs: 0,
    lastSuccessAt: new Date().toISOString(),
  });
}

export function recordProviderFailure(providerId: string, error: string): void {
  const prev = circuits.get(providerId) ?? { failures: 0, openedUntilMs: 0 };
  const failures = prev.failures + 1;
  circuits.set(providerId, {
    failures,
    openedUntilMs: failures >= FAILURE_THRESHOLD ? Date.now() + COOLDOWN_MS : 0,
    lastError: error,
    lastSuccessAt: prev.lastSuccessAt,
  });
}

export function getProviderDiagnostics() {
  return PROVIDER_REGISTRY.map((p) => {
    const st = circuits.get(p.id);
    const isOpen = st ? st.failures >= FAILURE_THRESHOLD && Date.now() < st.openedUntilMs : false;
    return {
      ...p,
      circuitStatus: isOpen ? "OPEN" : "CLOSED",
      consecutiveFailures: st?.failures ?? 0,
      lastSuccessAt: st?.lastSuccessAt ?? null,
      lastError: st?.lastError ?? null,
    };
  });
}
