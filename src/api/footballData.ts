import type { Fixture, TeamStats } from "../types";

// Dev: Vite proxy at /api. Prod: set VITE_API_BASE to your proxy URL (ending in /v4).
const BASE: string = import.meta.env.VITE_API_BASE ?? "/api";
const TTL_MS = 15 * 60 * 1000; // cache to protect the 10 req/min free limit

const cache = new Map<string, { at: number; data: unknown }>();

async function get<T>(path: string): Promise<T> {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.data as T;

  const res = await fetch(BASE + path);
  if (res.status === 429) throw new Error("Rate limit hit (10 req/min). Wait a minute.");
  if (res.status === 403) throw new Error("This competition isn't on your plan.");
  if (!res.ok) throw new Error(`API error ${res.status}`);

  const data = (await res.json()) as T;
  cache.set(path, { at: Date.now(), data });
  return data;
}

interface RawStandings {
  standings: { type: string; table: { team: { id: number; name: string }; playedGames: number; goalsFor: number; goalsAgainst: number }[] }[];
}
interface RawMatches {
  matches: { id: number; utcDate: string; homeTeam: { id: number; name: string }; awayTeam: { id: number; name: string } }[];
}

export async function fetchTeamStats(code: string): Promise<TeamStats[]> {
  const raw = await get<RawStandings>(`/competitions/${code}/standings`);
  const total = raw.standings.find((s) => s.type === "TOTAL") ?? raw.standings[0];
  return total.table.map((r) => ({
    id: r.team.id,
    name: r.team.name,
    played: r.playedGames,
    goalsFor: r.goalsFor,
    goalsAgainst: r.goalsAgainst,
  }));
}

export async function fetchFixtures(code: string, limit = 20): Promise<Fixture[]> {
  const raw = await get<RawMatches>(`/competitions/${code}/matches?status=SCHEDULED,TIMED`);
  return raw.matches.slice(0, limit).map((m) => ({
    id: m.id,
    date: m.utcDate,
    home: m.homeTeam,
    away: m.awayTeam,
  }));
}
