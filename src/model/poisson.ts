import type { Model, Prediction, TeamStats } from "../types";

export interface PoissonOptions {
  homeAdvantage: number; // multiplier on home goals
  awayFactor: number;    // multiplier on away goals
  shrinkGames: number;   // pseudo-games pulling small samples toward league average
  maxGoals: number;      // score grid size
}

export const DEFAULTS: PoissonOptions = { homeAdvantage: 1.1, awayFactor: 0.92, shrinkGames: 3, maxGoals: 8 };

const pmf = (k: number, lambda: number): number => {
  let f = 1;
  for (let i = 2; i <= k; i++) f *= i;
  return (Math.exp(-lambda) * lambda ** k) / f;
};

export const createPoissonModel = (opts: Partial<PoissonOptions> = {}): Model => {
  const o = { ...DEFAULTS, ...opts };

  const strength = (t: TeamStats, avg: number) => ({
    attack: (t.goalsFor + avg * o.shrinkGames) / (t.played + o.shrinkGames) / avg,
    defence: (t.goalsAgainst + avg * o.shrinkGames) / (t.played + o.shrinkGames) / avg,
  });

  return (home, away, avg): Prediction => {
    const h = strength(home, avg);
    const a = strength(away, avg);
    const homeXg = avg * o.homeAdvantage * h.attack * a.defence;
    const awayXg = avg * o.awayFactor * a.attack * h.defence;

    let homeWin = 0, draw = 0, awayWin = 0, over15 = 0, over25 = 0, btts = 0, best = { i: 0, j: 0, p: 0 };
    for (let i = 0; i <= o.maxGoals; i++) {
      for (let j = 0; j <= o.maxGoals; j++) {
        const p = pmf(i, homeXg) * pmf(j, awayXg);
        if (i > j) homeWin += p; else if (i === j) draw += p; else awayWin += p;
        if (i + j > 1) over15 += p;
        if (i + j > 2) over25 += p;
        if (i > 0 && j > 0) btts += p;
        if (p > best.p) best = { i, j, p };
      }
    }
    const total = homeWin + draw + awayWin; // normalise truncated grid
    const [hw, dr, aw] = [homeWin / total, draw / total, awayWin / total];
    return {
      homeXg, awayXg,
      homeWin: hw, draw: dr, awayWin: aw,
      over15: over15 / total,
      over25: over25 / total,
      btts: btts / total,
      likelyScore: `${best.i}-${best.j}`,
      pick: hw > dr && hw > aw ? "home" : aw > dr ? "away" : "draw",
    };
  };
};
