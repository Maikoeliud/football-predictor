import type { CornerPrediction, CornersModel, TeamCorners } from "../types";

export interface CornersOptions {
  homeFactor: number;
  awayFactor: number;
  shrinkGames: number; // pseudo-games pulling small samples toward the league average
  lines: number[];     // report P(total corners > line) for each
}

export const CORNER_DEFAULTS: CornersOptions = { homeFactor: 1.06, awayFactor: 0.94, shrinkGames: 3, lines: [5, 9.5] };

// P(X <= k) for X ~ Poisson(lambda), built iteratively to avoid factorial overflow.
const poissonCdf = (k: number, lambda: number): number => {
  let term = Math.exp(-lambda), sum = term;
  for (let i = 1; i <= k; i++) { term *= lambda / i; sum += term; }
  return Math.min(sum, 1);
};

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
    return {
      homeXc, awayXc, expectedTotal: total,
      overs: o.lines.map((line) => ({ line, prob: 1 - poissonCdf(Math.floor(line), total) })),
    };
  };
};
