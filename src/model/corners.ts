import type { CornerPrediction, CornersModel, TeamCorners } from "../types";

export interface CornersOptions {
  homeFactor: number;
  awayFactor: number;
  shrinkGames: number; // pseudo-games pulling small samples toward the league average
  lines: number[];     // report P(total corners > line) for each
}

export const CORNER_DEFAULTS: CornersOptions = {
  homeFactor: 1.06,
  awayFactor: 0.94,
  shrinkGames: 3,
  lines: [7.5, 8.5, 9.5, 10.5, 11.5],
};
// Poisson for the corners
// P(X <= k) for X ~ Poisson(lambda), built iteratively to avoid factorial overflow.
const poissonCdf = (k: number, lambda: number): number => {
  let term = Math.exp(-lambda), sum = term;
  for (let i = 1; i <= k; i++) { term *= lambda / i; sum += term; }
  return Math.min(sum, 1);
};

const poissonPmf = (k: number, lambda: number): number => {
  let term = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) term *= lambda / i;
  return term;
};
// creating corners model
export const createCornersModel = (opts: Partial<CornersOptions> = {}): CornersModel => {
  const o = { ...CORNER_DEFAULTS, ...opts };

  const strength = (t: TeamCorners, avg: number) => ({
    attack: (t.cornersFor + avg * o.shrinkGames) / (t.played + o.shrinkGames) / avg,
    defence: (t.cornersAgainst + avg * o.shrinkGames) / (t.played + o.shrinkGames) / avg,
  });

  return (home, away, avg): CornerPrediction => {
    const h = strength(home, avg);
    const a = strength(away, avg);
    const homeXc = avg * o.homeFactor * h.attack * a.defence;
    const awayXc = avg * o.awayFactor * a.attack * h.defence;
    const total = homeXc + awayXc;
    const overUnder = o.lines.map((line) => {
      const over = 1 - poissonCdf(Math.floor(line), total);
      return { line, over, under: 1 - over };
    });
    const exactTotals = Array.from({ length: 31 }, (_, k) => ({
      total: k,
      probability: poissonPmf(k, total),
    }))
      .sort((a, b) => b.probability - a.probability)
      .slice(0, 5);
    return {
      homeXc, awayXc, expectedTotal: total,
      overs: o.lines.map((line) => ({ line, prob: 1 - poissonCdf(Math.floor(line), total) })),
      overUnder,
      exactTotals,
    };
  };
};
