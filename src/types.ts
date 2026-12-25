export interface League {
  code: string;              // football-data.org code
  name: string;
  afId?: number;             // API-Football league id (needed for corners)
  calendarYearSeason?: boolean; // true for leagues whose season = calendar year (e.g. Brazil)
}

export interface TeamStats {
  id: number;
  name: string;
  played: number;
  goalsFor: number;
  goalsAgainst: number;
}

export interface Fixture {
  id: number;
  date: string; // ISO
  home: { id: number; name: string };
  away: { id: number; name: string };
}

export interface Prediction {
  homeXg: number;      // expected goals
  awayXg: number;
  homeWin: number;     // probabilities 0..1
  draw: number;
  awayWin: number;
  likelyScore: string; // e.g. "2-1"
  over15: number;      // P(total goals >= 2)
  over25: number;      // P(total goals >= 3)
  btts: number;        // both teams to score
  pick: "home" | "draw" | "away";
}

/** Any prediction model must match this signature, so models are swappable. */
export type Model = (home: TeamStats, away: TeamStats, leagueAvgGoals: number) => Prediction;

/** Corner stats per team, averaged over a recent sample of matches. */
export interface TeamCorners {
  id: number;
  name: string;
  played: number;
  cornersFor: number;
  cornersAgainst: number;
}

export interface CornerPrediction {
  homeXc: number;
  awayXc: number;
  expectedTotal: number;
  overs: { line: number; prob: number }[]; // P(total corners > line)
}

export type CornersModel = (home: TeamCorners, away: TeamCorners, avgPerTeam: number) => CornerPrediction;
