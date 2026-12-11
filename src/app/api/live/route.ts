import { NextResponse } from "next/server";
import { INITIAL_MATCHES } from "@/data/matchesData";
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

function mapEspnState(state?: string): MatchStatus {
  if (state === "in") return "LIVE";
  if (state === "post") return "FINISHED";
  return "UPCOMING";
}

async function fetchEspnFeed(cfg: EspnFeedConfig): Promise<MatchRecord[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3200);
  try {
    const res = await fetch(cfg.url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: 30 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const events = Array.isArray(data?.events) ? data.events.slice(0, 4) : [];

    const normalized: MatchRecord[] = [];
    for (const ev of events) {
      const comp = ev?.competitions?.[0];
      const competitors = comp?.competitors;
      if (!Array.isArray(competitors) || competitors.length < 2) continue;

      const homeRaw = competitors.find((c: { homeAway?: string }) => c.homeAway === "home") ?? competitors[0];
      const awayRaw = competitors.find((c: { homeAway?: string }) => c.homeAway === "away") ?? competitors[1];

      const statusState = ev?.status?.type?.state;
      const status = mapEspnState(statusState);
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
        startTimeUtc: ev?.date || new Date().toISOString(),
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
            label: "Live Feed Source",
            homeValue: "ESPN Public API",
            awayValue: cfg.leagueShort,
            homePct: 50,
          },
        ],
        events: [],
        dataSource: "LIVE_API",
        summaryNote: ev?.status?.type?.description || `${cfg.leagueName} live feed`,
      });
    }
    return normalized;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET() {
  const settled = await Promise.allSettled(ESPN_PUBLIC_FEEDS.map((cfg) => fetchEspnFeed(cfg)));
  const liveApiMatches: MatchRecord[] = [];
  let liveFeedsOnline = 0;

  for (const res of settled) {
    if (res.status === "fulfilled" && res.value.length > 0) {
      liveFeedsOnline++;
      liveApiMatches.push(...res.value);
    }
  }

  // Merge live API matches first, followed by our curated 16-sport pulse coverage
  const merged = [...liveApiMatches, ...INITIAL_MATCHES];

  return NextResponse.json({
    syncedAt: new Date().toISOString(),
    liveFeedsOnline,
    totalFeedsChecked: ESPN_PUBLIC_FEEDS.length,
    liveApiMatchCount: liveApiMatches.length,
    totalMatches: merged.length,
    matches: merged,
  });
}
