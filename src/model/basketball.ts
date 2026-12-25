import type { BasketballTeamStats } from "../api/basketball";

export interface BasketballPrediction {
  homeWin: number;
  awayWin: number;
  homeScore: number;
  awayScore: number;
  total: number;
  pick: "home" | "away";
  basedOnSeason: string;
}

export function predictBasketball(
  home: BasketballTeamStats,
  away: BasketballTeamStats,
): BasketballPrediction | null {
  if (!home.played || !away.played || !home.pointsFor || !away.pointsFor)
    return null;

  const homeScoring = home.pointsFor / home.played;
  const awayConceding = away.pointsAgainst / away.played;
  const awayScoring = away.pointsFor / away.played;
  const homeConceding = home.pointsAgainst / home.played;
  const homeScore = Math.round((homeScoring + awayConceding) / 2 + 2.5);
  const awayScore = Math.round((awayScoring + homeConceding) / 2);
  const winRateDifference = home.wins / home.played - away.wins / away.played;
  const ratingDifference = homeScore - awayScore + winRateDifference * 10;
  const homeWin = 1 / (1 + Math.exp(-ratingDifference / 11));

  return {
    homeWin,
    awayWin: 1 - homeWin,
    homeScore,
    awayScore,
    total: homeScore + awayScore,
    pick: homeWin >= 0.5 ? "home" : "away",
    basedOnSeason: home.season,
  };
}
