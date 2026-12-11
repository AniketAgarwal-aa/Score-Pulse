export type SportSlug =
  | "cricket"
  | "football"
  | "basketball"
  | "tennis"
  | "formula1"
  | "badminton"
  | "nfl"
  | "baseball"
  | "hockey"
  | "rugby"
  | "golf"
  | "mma"
  | "volleyball"
  | "tabletennis"
  | "fieldhockey"
  | "esports"
  | "kabaddi"
  | "khokho"
  | "chess"
  | "athletics"
  | "swimming"
  | "cycling"
  | "motogp"
  | "formulae"
  | "squash"
  | "padel"
  | "pickleball"
  | "wrestling"
  | "boxing"
  | "snooker"
  | "alpine_skiing"
  | "archery";

export type SportCategory =
  | "TEAM"
  | "RACKET"
  | "MOTORSPORT"
  | "INDIVIDUAL"
  | "COMBAT"
  | "PRECISION"
  | "WINTER"
  | "MIND"
  | "TRADITIONAL"
  | "ESPORTS";

export type MatchStatus =
  | "LIVE"
  | "UPCOMING"
  | "FINISHED"
  | "POSTPONED"
  | "SUSPENDED"
  | "ABANDONED";

/**
 * Strict data provenance classification:
 * Never conflate synthetic/demo fixtures with verified live provider feeds.
 */
export type DataSource =
  | "LIVE_API"
  | "DELAYED_API"
  | "HISTORICAL_ARCHIVE"
  | "CURATED_SIM";

export interface SportCapabilities {
  liveApi: boolean;
  delayedApi: boolean;
  scoringEngine: boolean;
  historicalArchive: boolean;
  officialRankings: boolean;
  analyticalElo: boolean;
  providerNames: string[];
}

export interface SportDefinition {
  id: number;
  slug: SportSlug;
  name: string;
  shortName: string;
  category: SportCategory;
  governingBody: string;
  scoringModel: string;
  accentColor: string;
  emoji: string;
  leagues: string[];
  rankingBoards: string[];
  indiaSpotlight?: boolean;
  olympicDiscipline?: boolean;
  capabilities: SportCapabilities;
}

export interface CompetitorSide {
  id: string;
  name: string;
  shortCode: string;
  countryCode: string;
  flag: string;
  score: string;
  subScore?: string;
  elo: number;
  rank?: number;
}

export interface MatchStatRow {
  label: string;
  homeValue: string;
  awayValue: string;
  homePct: number;
}

export interface MatchEventItem {
  id: string;
  clock: string;
  side: "HOME" | "AWAY" | "NEUTRAL";
  type: string;
  description: string;
  impactDelta?: number;
}

export interface MatchRecord {
  id: string;
  sport: SportSlug;
  league: string;
  leagueShort: string;
  venue: string;
  city: string;
  country?: string;
  status: MatchStatus;
  clockDisplay: string;
  startTimeUtc: string;
  home: CompetitorSide;
  away: CompetitorSide;
  periodLabel?: string;
  periods?: { label: string; home: string; away: string }[];
  stats: MatchStatRow[];
  events: MatchEventItem[];
  dataSource: DataSource;
  providerName?: string;
  fetchedAtUtc?: string;
  summaryNote?: string;
  indiaFeatured?: boolean;
}

export interface RankingEntry {
  id: string;
  sport: SportSlug;
  board: string;
  rank: number;
  previousRank: number;
  name: string;
  shortCode: string;
  countryCode: string;
  flag: string;
  points: number;
  elo: number;
  glickoRd: number;
  glickoVol?: number;
  matchesPlayed: number;
  winRatePct: number;
  form: ("W" | "L" | "D")[];
  trend: number[];
  entityType: "TEAM" | "ATHLETE";
  rankingClass?: "OFFICIAL" | "ANALYTICAL";
  subtitle?: string;
  /** Optional 5-axis Sports DNA (0-100): Attack, Defense, Consistency, Clutch, Tempo */
  dna?: [number, number, number, number, number];
}

export interface H2HRecord {
  sport: SportSlug;
  competitorA: string;
  competitorB: string;
  aWins: number;
  bWins: number;
  draws: number;
  lastMeeting: string;
  lastSummary: string;
}

export interface EloPrediction {
  homeWinProb: number;
  awayWinProb: number;
  drawProb: number;
  homeWinDelta: number;
  awayWinDelta: number;
  upsetFactor: number;
  confidencePct: number;
  monteCarloTrials: number;
  simulatedHomeWins: number;
  simulatedAwayWins: number;
  simulatedDraws: number;
}

export interface ProviderMetadata {
  id: string;
  name: string;
  sports: SportSlug[];
  dataTypes: ("LIVE_SCORES" | "STANDINGS" | "HISTORICAL" | "TELEMETRY" | "GAMES")[];
  authRequired: boolean;
  licenseNote: string;
  rateLimitNote: string;
  expectedLatency: string;
  attributionRequired: boolean;
  baseUrl: string;
}

export interface WorldVenuePin {
  id: string;
  name: string;
  city: string;
  country: string;
  flag: string;
  sport: SportSlug;
  /** Normalized flat 2D equirectangular coordinates (x: 0..1000, y: 0..500) */
  x: number;
  y: number;
  capacity: number;
  notableEvent: string;
  indiaHub?: boolean;
}

export interface JournalEntry {
  id: string;
  matchTitle: string;
  sport: SportSlug;
  date: string;
  rating: number;
  note: string;
}
