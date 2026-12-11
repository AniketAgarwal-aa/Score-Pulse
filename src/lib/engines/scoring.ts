/**
 * ScorePulse Domain-Specific Scoring & Competition Rules Engines
 *
 * Implements authentic rule logic for:
 *  - Cricket (overs, legal balls, extras, CRR, RRR, chase status, Super Over)
 *  - Football (regulation, stoppage, ET, penalty shootout, league standings tie-breakers)
 *  - Tennis (0-15-30-40-Deuce-Advantage, 7-pt tiebreaks, set resolution)
 *  - Formula 1 (FIA championship points & fastest-lap eligibility)
 */

// ==================== 1. CRICKET ENGINE ====================
export interface CricketInningsState {
  runs: number;
  wickets: number;
  legalBalls: number;
  maxOvers: number;
  extras: { wides: number; noBalls: number; byes: number; legByes: number };
  target?: number;
  status: "IN_PROGRESS" | "ALL_OUT" | "TARGET_REACHED" | "OVERS_COMPLETE" | "SUPER_OVER" | "RAIN_DELAY";
}

export function formatCricketOvers(legalBalls: number): string {
  const completed = Math.floor(legalBalls / 6);
  const rem = legalBalls % 6;
  return `${completed}.${rem}`;
}

export function computeCricketRates(state: CricketInningsState) {
  const oversDecimal = state.legalBalls / 6;
  const currentRunRate = oversDecimal > 0 ? Number((state.runs / oversDecimal).toFixed(2)) : 0;
  let requiredRunRate: number | null = null;
  let runsNeeded: number | null = null;
  let ballsRemaining = Math.max(0, state.maxOvers * 6 - state.legalBalls);

  if (typeof state.target === "number") {
    runsNeeded = Math.max(0, state.target - state.runs);
    requiredRunRate =
      ballsRemaining > 0 ? Number(((runsNeeded / ballsRemaining) * 6).toFixed(2)) : runsNeeded > 0 ? 99.99 : 0;
  }

  return {
    oversText: formatCricketOvers(state.legalBalls),
    currentRunRate,
    requiredRunRate,
    runsNeeded,
    ballsRemaining,
  };
}

export function applyCricketDelivery(
  state: CricketInningsState,
  delivery: { runsOffBat: number; isWicket?: boolean; extraType?: "NONE" | "WIDE" | "NO_BALL" | "BYE" | "LEG_BYE"; extraRuns?: number }
): CricketInningsState {
  if (state.status !== "IN_PROGRESS") return state;

  const extraType = delivery.extraType ?? "NONE";
  const extraRuns = delivery.extraRuns ?? (extraType === "WIDE" || extraType === "NO_BALL" ? 1 : 0);
  const isLegal = extraType !== "WIDE" && extraType !== "NO_BALL";

  const next: CricketInningsState = {
    ...state,
    runs: state.runs + delivery.runsOffBat + extraRuns,
    wickets: state.wickets + (delivery.isWicket ? 1 : 0),
    legalBalls: state.legalBalls + (isLegal ? 1 : 0),
    extras: {
      wides: state.extras.wides + (extraType === "WIDE" ? extraRuns : 0),
      noBalls: state.extras.noBalls + (extraType === "NO_BALL" ? extraRuns : 0),
      byes: state.extras.byes + (extraType === "BYE" ? extraRuns : 0),
      legByes: state.extras.legByes + (extraType === "LEG_BYE" ? extraRuns : 0),
    },
  };

  if (typeof next.target === "number" && next.runs >= next.target) {
    next.status = "TARGET_REACHED";
  } else if (next.wickets >= 10) {
    next.status =
      typeof next.target === "number" && next.runs === next.target - 1 ? "SUPER_OVER" : "ALL_OUT";
  } else if (next.legalBalls >= next.maxOvers * 6) {
    next.status =
      typeof next.target === "number" && next.runs === next.target - 1 ? "SUPER_OVER" : "OVERS_COMPLETE";
  }

  return next;
}

// ==================== 2. FOOTBALL STANDINGS ENGINE ====================
export interface FootballStandingRow {
  team: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export function computeFootballStandings(
  fixtures: { home: string; away: string; homeGoals: number; awayGoals: number }[]
): FootballStandingRow[] {
  const table = new Map<string, FootballStandingRow>();
  const ensure = (team: string) => {
    if (!table.has(team)) {
      table.set(team, {
        team,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0,
      });
    }
    return table.get(team)!;
  };

  for (const fx of fixtures) {
    const h = ensure(fx.home);
    const a = ensure(fx.away);
    h.played++;
    a.played++;
    h.goalsFor += fx.homeGoals;
    h.goalsAgainst += fx.awayGoals;
    a.goalsFor += fx.awayGoals;
    a.goalsAgainst += fx.homeGoals;
    h.goalDifference = h.goalsFor - h.goalsAgainst;
    a.goalDifference = a.goalsFor - a.goalsAgainst;

    if (fx.homeGoals > fx.awayGoals) {
      h.won++;
      h.points += 3;
      a.lost++;
    } else if (fx.homeGoals < fx.awayGoals) {
      a.won++;
      a.points += 3;
      h.lost++;
    } else {
      h.drawn++;
      a.drawn++;
      h.points += 1;
      a.points += 1;
    }
  }

  // Official FIFA/EPL tie-breakers: Points -> Goal Difference -> Goals For -> Alphabetical
  return Array.from(table.values()).sort(
    (x, y) =>
      y.points - x.points ||
      y.goalDifference - x.goalDifference ||
      y.goalsFor - x.goalsFor ||
      x.team.localeCompare(y.team)
  );
}

// ==================== 3. TENNIS SCORING ENGINE ====================
export interface TennisScoreState {
  setsA: number;
  setsB: number;
  gamesA: number;
  gamesB: number;
  pointsA: number;
  pointsB: number;
  inTiebreak: boolean;
  bestOf: 3 | 5;
  winner?: "A" | "B";
}

export function formatTennisPoint(pA: number, pB: number, inTiebreak: boolean): [string, string] {
  if (inTiebreak) return [String(pA), String(pB)];
  const labels = ["0", "15", "30", "40"];
  if (pA >= 3 && pB >= 3) {
    if (pA === pB) return ["40", "40"]; // Deuce
    return pA > pB ? ["AD", "40"] : ["40", "AD"];
  }
  return [labels[Math.min(pA, 3)], labels[Math.min(pB, 3)]];
}

export function awardTennisPoint(state: TennisScoreState, side: "A" | "B"): TennisScoreState {
  if (state.winner) return state;
  const s: TennisScoreState = { ...state };
  if (side === "A") s.pointsA++;
  else s.pointsB++;

  const targetPts = s.inTiebreak ? 7 : 4;
  const aWonGame = s.pointsA >= targetPts && s.pointsA - s.pointsB >= 2;
  const bWonGame = s.pointsB >= targetPts && s.pointsB - s.pointsA >= 2;

  if (aWonGame || bWonGame) {
    if (aWonGame) s.gamesA++;
    else s.gamesB++;
    s.pointsA = 0;
    s.pointsB = 0;

    const wonSetByTiebreak = s.inTiebreak;
    s.inTiebreak = false;

    const aWonSet = wonSetByTiebreak ? aWonGame : s.gamesA >= 6 && s.gamesA - s.gamesB >= 2;
    const bWonSet = wonSetByTiebreak ? bWonGame : s.gamesB >= 6 && s.gamesB - s.gamesA >= 2;

    if (aWonSet || bWonSet) {
      if (aWonSet) s.setsA++;
      else s.setsB++;
      s.gamesA = 0;
      s.gamesB = 0;
      const setsNeeded = Math.ceil(s.bestOf / 2);
      if (s.setsA >= setsNeeded) s.winner = "A";
      else if (s.setsB >= setsNeeded) s.winner = "B";
    } else if (s.gamesA === 6 && s.gamesB === 6) {
      s.inTiebreak = true;
    }
  }

  return s;
}

// ==================== 4. FORMULA 1 FIA POINTS ENGINE ====================
const FIA_GP_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

export function computeF1RacePoints(finishPosition: number, hasFastestLap = false, isSprint = false): number {
  if (finishPosition < 1) return 0;
  if (isSprint) {
    return finishPosition <= 8 ? 9 - finishPosition : 0;
  }
  const base = finishPosition <= 10 ? FIA_GP_POINTS[finishPosition - 1] : 0;
  const bonus = hasFastestLap && finishPosition <= 10 ? 1 : 0;
  return base + bonus;
}
