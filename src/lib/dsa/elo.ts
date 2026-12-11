import type { EloPrediction, SportSlug } from "@/types/sports";

/**
 * ScorePulse DAA Core — Elo / Glicko-2 Win-Probability & Monte Carlo Engine
 *
 * Implements:
 *   - Logistic Expected Score E_A = 1 / (1 + 10^((R_B - R_A - H) / 400))
 *   - Glicko-2 uncertainty attenuation g(RD) = 1 / sqrt(1 + 3*q^2*RD^2 / pi^2)
 *   - Sport-calibrated draw probabilities (Football/Cricket Test/Rugby/Hockey vs no-draw sports)
 *   - 1,000-trial deterministic-seedable Monte Carlo simulation
 */

const DRAW_CAPABLE_SPORTS: Partial<Record<SportSlug, number>> = {
  football: 0.24,
  cricket: 0.08,
  rugby: 0.06,
  fieldhockey: 0.14,
  hockey: 0.12,
};

export function glickoAttenuation(rd: number): number {
  const q = Math.LN10 / 400;
  return 1 / Math.sqrt(1 + (3 * q * q * rd * rd) / (Math.PI * Math.PI));
}

export function predictMatchupElo(params: {
  sport: SportSlug;
  homeElo: number;
  awayElo: number;
  homeRd?: number;
  awayRd?: number;
  homeAdvantage?: number;
  kFactor?: number;
  formDelta?: number; // -40 to +40 bonus for recent form
  trials?: number;
}): EloPrediction {
  const {
    sport,
    homeElo,
    awayElo,
    homeRd = 55,
    awayRd = 55,
    homeAdvantage = 35,
    kFactor = 32,
    formDelta = 0,
    trials = 1000,
  } = params;

  const combinedRd = Math.sqrt(homeRd * homeRd + awayRd * awayRd);
  const gFactor = glickoAttenuation(combinedRd);
  const effectiveDiff = (homeElo - awayElo + homeAdvantage + formDelta) * gFactor;

  const rawHomeExpected = 1 / (1 + Math.pow(10, -effectiveDiff / 400));

  const baseDraw = DRAW_CAPABLE_SPORTS[sport] ?? 0;
  // Draw probability peaks when teams are evenly matched and decays with Elo gap
  const drawProb =
    baseDraw > 0
      ? Number((baseDraw * Math.exp(-Math.pow(effectiveDiff / 260, 2))).toFixed(4))
      : 0;

  const nonDrawMass = 1 - drawProb;
  const homeWinProb = Number((rawHomeExpected * nonDrawMass).toFixed(4));
  const awayWinProb = Number((Math.max(0, 1 - homeWinProb - drawProb)).toFixed(4));

  const homeWinDelta = Math.round(kFactor * (1 - rawHomeExpected));
  const awayWinDelta = Math.round(kFactor * rawHomeExpected);

  const upsetFactor = Number(
    (Math.min(homeWinProb, awayWinProb) > 0
      ? Math.max(homeWinProb, awayWinProb) / Math.min(homeWinProb, awayWinProb)
      : 10
    ).toFixed(2)
  );

  // Deterministic LCG PRNG for reproducible Monte Carlo trials
  let seed = Math.abs(Math.round(homeElo * 13 + awayElo * 29 + homeAdvantage * 7 + formDelta * 11)) % 2147483647;
  if (seed === 0) seed = 424242;
  const nextRand = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };

  let simulatedHomeWins = 0;
  let simulatedAwayWins = 0;
  let simulatedDraws = 0;

  for (let i = 0; i < trials; i++) {
    const r = nextRand();
    if (r < homeWinProb) simulatedHomeWins++;
    else if (r < homeWinProb + drawProb) simulatedDraws++;
    else simulatedAwayWins++;
  }

  const confidencePct = Math.round(Math.min(98, Math.max(55, gFactor * 100)));

  return {
    homeWinProb,
    awayWinProb,
    drawProb,
    homeWinDelta,
    awayWinDelta,
    upsetFactor,
    confidencePct,
    monteCarloTrials: trials,
    simulatedHomeWins,
    simulatedAwayWins,
    simulatedDraws,
  };
}
