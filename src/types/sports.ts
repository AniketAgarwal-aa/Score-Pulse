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
  | "esports";

export type SportCategory =
  | "TEAM"
  | "INDIVIDUAL"
  | "MOTORSPORT"
  | "COMBAT"
  | "ESPORTS";

export type MatchStatus = "LIVE" | "UPCOMING" | "FINISHED";

export type DataSource = "LIVE_API" | "CURATED_SIM";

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
  homePct: number; // 0-100 for bar visualization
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
  summaryNote?: string;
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
  matchesPlayed: number;
  winRatePct: number;
  form: ("W" | "L" | "D")[];
  trend: number[]; // last 6 ranking snapshots (points or Elo)
  entityType: "TEAM" | "ATHLETE";
  subtitle?: string;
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
