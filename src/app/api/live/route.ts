import { NextResponse } from "next/server";
import { INITIAL_MATCHES } from "@/data/matchesData";
import { LruCache } from "@/lib/dsa/lruCache";
import {
  canAttemptProvider,
  getProviderDiagnostics,
  recordProviderFailure,
  recordProviderSuccess,
} from "@/lib/providers/registry";
import type { MatchRecord, MatchStatus, SportSlug } from "@/types/sports";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface EspnFeedConfig {
  sport: SportSlug;
  leagueShort: string;
  leagueName: string;
  url: string;
}

const ESPN_PUBLIC_FEEDS: EspnFeedConfig[] = [
  {
    sport: "football",
    leagueShort: "EPL",
    leagueName: "English Premier League",
    url: "https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard",
  },
  {
    sport: "basketball",
    leagueShort: "NBA",
    leagueName: "NBA",
    url: "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard",
  },
  {
    sport: "nfl",
    leagueShort: "NFL",
    leagueName: "NFL",
    url: "https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard",
  },
  {
    sport: "hockey",
    leagueShort: "NHL",
    leagueName: "NHL",
    url: "https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard",
  },
  {
    sport: "baseball",
    leagueShort: "MLB",
    leagueName: "MLB",
    url: "https://site.api.espn.com/apis/site/v2/sports/baseball/mlb/scoreboard",
  },
];

// O(1) LRU Cache for polite 30-second server-side caching
const responseCache = new LruCache<string, MatchRecord[]>(16);

function mapEspnState(state?: string): MatchStatus {
  if (state === "in") return "LIVE";
  if (state === "post") return "FINISHED";
  return "UPCOMING";
}

async function fetchEspnFeed(cfg: EspnFeedConfig): Promise<MatchRecord[]> {
  const cached = responseCache.get(cfg.url);
  if (cached) return cached;

  if (!canAttemptProvider("espn-public")) return [];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3200);
  try {
    const res = await fetch(cfg.url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) {
      recordProviderFailure("espn-public", `HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    const events = Array.isArray(data?.events) ? data.events.slice(0, 4) : [];

    const normalized: MatchRecord[] = [];
    const fetchedAtUtc = new Date().toISOString();

    for (const ev of events) {
      const comp = ev?.competitions?.[0];
      const competitors = comp?.competitors;
      if (!Array.isArray(competitors) || competitors.length < 2) continue;

      const homeRaw =
        competitors.find((c: { homeAway?: string }) => c.homeAway === "home") ?? competitors[0];
      const awayRaw =
        competitors.find((c: { homeAway?: string }) => c.homeAway === "away") ?? competitors[1];

      const status = mapEspnState(ev?.status?.type?.state);
      const clockDisplay =
        ev?.status?.type?.shortDetail ||
        ev?.status?.type?.detail ||
        (status === "LIVE" ? "LIVE" : status === "FINISHED" ? "Final" : "Scheduled");

      normalized.push({
        id: `espn-${cfg.sport}-${ev.id}`,
        sport: cfg.sport,
        league: cfg.leagueName,
        leagueShort: cfg.leagueShort,
        venue: comp?.venue?.fullName || "Official Arena",
        city: comp?.venue?.address?.city || "Global",
        status,
        clockDisplay,
        startTimeUtc: ev?.date || fetchedAtUtc,
        home: {
          id: `espn-team-${homeRaw?.team?.id ?? "h"}`,
          name: homeRaw?.team?.displayName || "Home",
          shortCode: homeRaw?.team?.abbreviation || "HOM",
          countryCode: "US",
          flag: cfg.sport === "football" ? "🏴󠁧󠁢󠁥󠁮󠁧󠁿" : "🏟️",
          score: status === "UPCOMING" ? "—" : String(homeRaw?.score ?? "0"),
          subScore: homeRaw?.records?.[0]?.summary,
          elo: 1760,
        },
        away: {
          id: `espn-team-${awayRaw?.team?.id ?? "a"}`,
          name: awayRaw?.team?.displayName || "Away",
          shortCode: awayRaw?.team?.abbreviation || "AWY",
          countryCode: "US",
          flag: cfg.sport === "football" ? "🏴󠁧󠁢󠁥󠁮󠁧󠁿" : "🏟️",
          score: status === "UPCOMING" ? "—" : String(awayRaw?.score ?? "0"),
          subScore: awayRaw?.records?.[0]?.summary,
          elo: 1740,
        },
        stats: [
          {
            label: "Verified Data Source",
            homeValue: "ESPN Public API",
            awayValue: cfg.leagueShort,
            homePct: 50,
          },
        ],
        events: [],
        dataSource: "LIVE_API",
        providerName: "ESPN Public Scoreboard API",
        fetchedAtUtc,
        summaryNote: ev?.status?.type?.description || `${cfg.leagueName} verified live feed`,
      });
    }

    recordProviderSuccess("espn-public");
    responseCache.put(cfg.url, normalized, 30_000);
    return normalized;
  } catch (err) {
    recordProviderFailure("espn-public", err instanceof Error ? err.message : "Network timeout");
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET() {
  const settled = await Promise.allSettled(ESPN_PUBLIC_FEEDS.map((cfg) => fetchEspnFeed(cfg)));
  const verifiedLiveMatches: MatchRecord[] = [];
  let liveFeedsOnline = 0;

  for (const res of settled) {
    if (res.status === "fulfilled" && res.value.length > 0) {
      liveFeedsOnline++;
      verifiedLiveMatches.push(...res.value);
    }
  }

  // Explicitly separate verified live provider matches from curated simulation sandbox fixtures
  const sandboxMatches = INITIAL_MATCHES.map((m) => ({
    ...m,
    dataSource: "CURATED_SIM" as const,
    providerName: "ScorePulse Simulation Sandbox",
  }));

  return NextResponse.json({
    syncedAt: new Date().toISOString(),
    liveFeedsOnline,
    totalFeedsChecked: ESPN_PUBLIC_FEEDS.length,
    liveApiMatchCount: verifiedLiveMatches.length,
    sandboxMatchCount: sandboxMatches.length,
    cacheTelemetry: {
      hits: responseCache.hits,
      misses: responseCache.misses,
      evictions: responseCache.evictions,
      size: responseCache.size,
    },
    providers: getProviderDiagnostics(),
    verifiedLiveMatches,
    sandboxMatches,
    // Backward-compatible combined array (each item strictly carries dataSource provenance)
    matches: [...verifiedLiveMatches, ...sandboxMatches],
  });
}
