import type { League } from "./types";

// code = football-data.org, afId = API-Football league id. Add more here as needed.
export const LEAGUES: League[] = [
  { code: "PL", name: "Premier League", afId: 39 },
  { code: "PD", name: "La Liga", afId: 140 },
  { code: "BL1", name: "Bundesliga", afId: 78 },
  { code: "SA", name: "Serie A", afId: 135 },
  { code: "FL1", name: "Ligue 1", afId: 61 },
  { code: "DED", name: "Eredivisie", afId: 88 },
  { code: "PPL", name: "Primeira Liga", afId: 94 },
  { code: "ELC", name: "Championship", afId: 40 },
  { code: "BSA", name: "Brasileirão", afId: 71, calendarYearSeason: true },
  { code: "CL", name: "Champions League", afId: 2 },
];
