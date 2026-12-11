/**
 * ScorePulse Quantitative Models Engine
 *
 * 1. Authentic Mark Glickman Glicko-2 Rating System (2012 specification)
 *    with Illinois iterative volatility convergence.
 * 2. Independent Poisson Football Scoreline Matrix (0..6 goals)
 * 3. Calibration Evaluation: Brier Score & Log Loss
 */

const GLICKO2_SCALE = 173.7178;

export interface Glicko2Rating {
  rating: number; // default 1500
  rd: number; // default 350 (lower = higher certainty)
  volatility: number; // default 0.06
}

export interface Glicko2MatchResult {
  opponentRating: number;
  opponentRd: number;
  /** 1 = win, 0.5 = draw, 0 = loss */
  score: 0 | 0.5 | 1;
}

function gPhi(phi: number): number {
  return 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI));
}

function expectedGlicko(mu: number, muJ: number, phiJ: number): number {
  return 1 / (1 + Math.exp(-gPhi(phiJ) * (mu - muJ)));
}

/**
 * Full Glicko-2 rating period update using Mark Glickman's exact Illinois root-finding algorithm.
 */
export function updateGlicko2(
  player: Glicko2Rating,
  results: Glicko2MatchResult[],
  tau = 0.5
): Glicko2Rating {
  const mu = (player.rating - 1500) / GLICKO2_SCALE;
  const phi = player.rd / GLICKO2_SCALE;
  const sigma = player.volatility;

  if (results.length === 0) {
    const phiStar = Math.sqrt(phi * phi + sigma * sigma);
    return {
      rating: Number(player.rating.toFixed(2)),
      rd: Number(Math.min(350, phiStar * GLICKO2_SCALE).toFixed(2)),
      volatility: sigma,
    };
  }

  let vInv = 0;
  let deltaSum = 0;

  for (const res of results) {
    const muJ = (res.opponentRating - 1500) / GLICKO2_SCALE;
    const phiJ = res.opponentRd / GLICKO2_SCALE;
    const g = gPhi(phiJ);
    const E = expectedGlicko(mu, muJ, phiJ);
    vInv += g * g * E * (1 - E);
    deltaSum += g * (res.score - E);
  }

  const v = 1 / vInv;
  const delta = v * deltaSum;

  // Step 5: Compute new volatility sigma' via Illinois algorithm
  const a = Math.log(sigma * sigma);
  const f = (x: number) => {
    const ex = Math.exp(x);
    const num = ex * (delta * delta - phi * phi - v - ex);
    const den = 2 * Math.pow(phi * phi + v + ex, 2);
    return num / den - (x - a) / (tau * tau);
  };

  let A = a;
  let B: number;
  if (delta * delta > phi * phi + v) {
    B = Math.log(delta * delta - phi * phi - v);
  } else {
    let k = 1;
    while (f(a - k * tau) < 0 && k < 50) k++;
    B = a - k * tau;
  }

  let fA = f(A);
  let fB = f(B);
  const eps = 1e-6;

  for (let iter = 0; iter < 60 && Math.abs(B - A) > eps; iter++) {
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);
    if (fC * fB <= 0) {
      A = B;
      fA = fB;
    } else {
      fA = fA / 2;
    }
    B = C;
    fB = fC;
  }

  const sigmaPrime = Math.exp(A / 2);
  const phiStar = Math.sqrt(phi * phi + sigmaPrime * sigmaPrime);
  const phiPrime = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  const muPrime = mu + phiPrime * phiPrime * deltaSum;

  return {
    rating: Number((GLICKO2_SCALE * muPrime + 1500).toFixed(2)),
    rd: Number((GLICKO2_SCALE * phiPrime).toFixed(2)),
    volatility: Number(sigmaPrime.toFixed(6)),
  };
}

// ==================== POISSON FOOTBALL SCORE MATRIX ====================
function poissonPmf(k: number, lambda: number): number {
  let fact = 1;
  for (let i = 2; i <= k; i++) fact *= i;
  return (Math.pow(lambda, k) * Math.exp(-lambda)) / fact;
}

export interface PoissonMatchMatrix {
  lambdaHome: number;
  lambdaAway: number;
  homeWinProb: number;
  drawProb: number;
  awayWinProb: number;
  topScorelines: { home: number; away: number; prob: number }[];
  matrix: number[][]; // 6x6 probabilities
}

export function computePoissonFootballModel(homeElo: number, awayElo: number, homeAdvantage = 60): PoissonMatchMatrix {
  // Convert Elo differential into expected goal lambdas around league mean 1.42
  const diff = (homeElo + homeAdvantage - awayElo) / 400;
  const lambdaHome = Number(Math.max(0.35, Math.min(3.6, 1.42 * Math.pow(1.65, diff))).toFixed(2));
  const lambdaAway = Number(Math.max(0.35, Math.min(3.6, 1.25 * Math.pow(1.65, -diff))).toFixed(2));

  const maxGoals = 5;
  const matrix: number[][] = [];
  const scorelines: { home: number; away: number; prob: number }[] = [];
  let homeWinProb = 0;
  let drawProb = 0;
  let awayWinProb = 0;

  for (let h = 0; h <= maxGoals; h++) {
    const row: number[] = [];
    for (let a = 0; a <= maxGoals; a++) {
      const p = poissonPmf(h, lambdaHome) * poissonPmf(a, lambdaAway);
      row.push(Number(p.toFixed(4)));
      scorelines.push({ home: h, away: a, prob: Number(p.toFixed(4)) });
      if (h > a) homeWinProb += p;
      else if (h === a) drawProb += p;
      else awayWinProb += p;
    }
    matrix.push(row);
  }

  const total = homeWinProb + drawProb + awayWinProb || 1;
  scorelines.sort((x, y) => y.prob - x.prob);

  return {
    lambdaHome,
    lambdaAway,
    homeWinProb: Number((homeWinProb / total).toFixed(4)),
    drawProb: Number((drawProb / total).toFixed(4)),
    awayWinProb: Number((awayWinProb / total).toFixed(4)),
    topScorelines: scorelines.slice(0, 5),
    matrix,
  };
}

// ==================== CALIBRATION METRICS ====================
export function computeBrierAndLogLoss(
  samples: { predictedProb: number; actualOutcome: 0 | 1 }[]
): { brierScore: number; logLoss: number } {
  if (samples.length === 0) return { brierScore: 0, logLoss: 0 };
  let brier = 0;
  let ll = 0;
  const eps = 1e-12;
  for (const s of samples) {
    const p = Math.min(1 - eps, Math.max(eps, s.predictedProb));
    brier += Math.pow(p - s.actualOutcome, 2);
    ll += -(s.actualOutcome * Math.log(p) + (1 - s.actualOutcome) * Math.log(1 - p));
  }
  return {
    brierScore: Number((brier / samples.length).toFixed(4)),
    logLoss: Number((ll / samples.length).toFixed(4)),
  };
}
