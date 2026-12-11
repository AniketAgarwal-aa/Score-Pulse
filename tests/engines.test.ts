import { describe, expect, it } from "vitest";
import {
  applyCricketDelivery,
  awardTennisPoint,
  computeF1RacePoints,
  computeFootballStandings,
  formatCricketOvers,
  formatTennisPoint,
  type CricketInningsState,
  type TennisScoreState,
} from "@/lib/engines/scoring";
import {
  computeBrierAndLogLoss,
  computePoissonFootballModel,
  updateGlicko2,
} from "@/lib/engines/glicko2";
import { predictMatchupElo } from "@/lib/dsa/elo";

describe("Sport-Specific Scoring Engines", () => {
  it("Cricket: wides do not increment legal balls; exact chase triggers TARGET_REACHED", () => {
    let state: CricketInningsState = {
      runs: 10,
      wickets: 0,
      legalBalls: 5,
      maxOvers: 1,
      extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0 },
      target: 16,
      status: "IN_PROGRESS",
    };
    state = applyCricketDelivery(state, { runsOffBat: 0, extraType: "WIDE", extraRuns: 1 });
    expect(state.runs).toBe(11);
    expect(state.legalBalls).toBe(5);
    expect(formatCricketOvers(state.legalBalls)).toBe("0.5");

    state = applyCricketDelivery(state, { runsOffBat: 6 });
    expect(state.runs).toBe(17);
    expect(state.legalBalls).toBe(6);
    expect(state.status).toBe("TARGET_REACHED");
  });

  it("Football: applies FIFA points -> goal difference -> goals for tie-breakers", () => {
    const table = computeFootballStandings([
      { home: "Arsenal", away: "Chelsea", homeGoals: 3, awayGoals: 1 },
      { home: "Man City", away: "Spurs", homeGoals: 2, awayGoals: 0 },
    ]);
    // Both have 3 pts and +2 GD, Arsenal leads on Goals For (3 vs 2)
    expect(table[0].team).toBe("Arsenal");
    expect(table[1].team).toBe("Man City");
  });

  it("Tennis: handles 40-40 Deuce -> Advantage -> Game transition accurately", () => {
    let t: TennisScoreState = {
      setsA: 0,
      setsB: 0,
      gamesA: 0,
      gamesB: 0,
      pointsA: 3,
      pointsB: 3,
      inTiebreak: false,
      bestOf: 3,
    };
    expect(formatTennisPoint(t.pointsA, t.pointsB, false)).toEqual(["40", "40"]);
    t = awardTennisPoint(t, "A");
    expect(formatTennisPoint(t.pointsA, t.pointsB, false)).toEqual(["AD", "40"]);
    t = awardTennisPoint(t, "A");
    expect(t.gamesA).toBe(1);
    expect(t.pointsA).toBe(0);
  });

  it("Formula 1: allocates FIA GP points + top-10 fastest lap bonus", () => {
    expect(computeF1RacePoints(1, true)).toBe(26);
    expect(computeF1RacePoints(11, true)).toBe(0); // outside top 10 gets no FL point
    expect(computeF1RacePoints(1, false, true)).toBe(8); // Sprint P1 = 8 pts
  });
});

describe("Quantitative Models — Glicko-2, Poisson & Calibration", () => {
  it("matches Mark Glickman's canonical 2012 Glicko-2 worked example", () => {
    const updated = updateGlicko2(
      { rating: 1500, rd: 200, volatility: 0.06 },
      [
        { opponentRating: 1400, opponentRd: 30, score: 1 },
        { opponentRating: 1550, opponentRd: 100, score: 0 },
        { opponentRating: 1700, opponentRd: 300, score: 0 },
      ],
      0.5
    );
    // Glickman (2012) reference values: r' ≈ 1464.06, RD' ≈ 151.52, sigma' ≈ 0.05999
    expect(Math.abs(updated.rating - 1464.06)).toBeLessThan(0.5);
    expect(Math.abs(updated.rd - 151.52)).toBeLessThan(0.5);
    expect(Math.abs(updated.volatility - 0.05999)).toBeLessThan(0.001);
  });

  it("Poisson football score matrix sums to 1.0 and ranks realistic scorelines", () => {
    const m = computePoissonFootballModel(2000, 1980, 40);
    expect(Math.abs(m.homeWinProb + m.drawProb + m.awayWinProb - 1)).toBeLessThan(0.005);
    expect(m.topScorelines.length).toBe(5);
  });

  it("Elo + Monte Carlo probabilities sum to 1 and calibration metrics are bounded", () => {
    const pred = predictMatchupElo({ sport: "football", homeElo: 1985, awayElo: 2012 });
    expect(Math.abs(pred.homeWinProb + pred.drawProb + pred.awayWinProb - 1)).toBeLessThan(0.005);
    expect(pred.simulatedHomeWins + pred.simulatedDraws + pred.simulatedAwayWins).toBe(1000);

    const cal = computeBrierAndLogLoss([
      { predictedProb: 0.8, actualOutcome: 1 },
      { predictedProb: 0.2, actualOutcome: 0 },
    ]);
    expect(cal.brierScore).toBe(0.04);
    expect(cal.logLoss).toBeLessThan(0.25);
  });
});
