export interface BasketballFixture {
  id: number;
  date: string;
  league: { id: number; name: string; season: string };
  home: { id: number; name: string };
  away: { id: number; name: string };
}

export interface BasketballTeamStats {
  id: number;
  played: number;
  wins: number;
  pointsFor: number;
  pointsAgainst: number;
  season: string;
}

const BASE = "/basketball";
const TTL_MS = 15 * 60 * 1000;
const cache = new Map<string, { at: number; data: unknown }>();
let currentSeasonUnavailable = false;

interface ApiResponse<T> {
  response: T;
  errors?: Record<string, string> | string[];
}

async function get<T>(path: string): Promise<T> {
  const cached = cache.get(path);
  if (cached && Date.now() - cached.at < TTL_MS) return cached.data as T;

  const response = await fetch(BASE + path);
  if (response.status === 429)
    throw new Error("Basketball API rate limit reached. Try again later.");
  if (response.status === 403)
    throw new Error("Basketball data is not included in this API-Sports plan.");
  if (!response.ok) throw new Error(`Basketball API error ${response.status}`);

  const payload = (await response.json()) as ApiResponse<T>;
  if (payload.errors && Object.keys(payload.errors).length > 0) {
    const message = Object.values(payload.errors).join(" ");
    throw new Error(
      message ||
        "Basketball API request failed. Check your API-Sports key and plan.",
    );
  }
  cache.set(path, { at: Date.now(), data: payload.response });
  return payload.response;
}

export async function fetchBasketballGames(
  date: string,
): Promise<BasketballFixture[]> {
  const games = await get<Record<string, unknown>[]>(
    `/games?date=${encodeURIComponent(date)}`,
  );
  return games.flatMap(game => {
    const status = (
      game.status as { short?: string } | undefined
    )?.short?.toUpperCase();
    if (["FT", "AOT", "AWD", "WO", "CANC", "PST", "ABD"].includes(status ?? ""))
      return [];
    const teams = game.teams as
      | {
          home?: { id?: number; name?: string };
          away?: { id?: number; name?: string };
        }
      | undefined;
    const league = game.league as
      | { id?: number; name?: string; season?: string | number }
      | undefined;
    const id = Number(game.id);
    if (
      !teams?.home?.id ||
      !teams.home.name ||
      !teams.away?.id ||
      !teams.away.name ||
      !league?.id ||
      !league.name ||
      !Number.isFinite(id)
    )
      return [];
    return [
      {
        id,
        date: String(game.date ?? `${date}T00:00:00Z`),
        league: {
          id: league.id,
          name: league.name,
          season: String(league.season ?? ""),
        },
        home: { id: teams.home.id, name: teams.home.name },
        away: { id: teams.away.id, name: teams.away.name },
      },
    ];
  });
}

function collectStandings(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  const rows: Record<string, unknown>[] = [];
  for (const item of value) {
    if (item && typeof item === "object") {
      const row = item as Record<string, unknown>;
      if (
        row.team &&
        typeof row.team === "object" &&
        row.games &&
        typeof row.games === "object"
      )
        rows.push(row);
      else rows.push(...collectStandings(Object.values(row)));
    }
  }
  return rows;
}

function numeric(value: unknown): number {
  const result = Number(value);
  return Number.isFinite(result) ? result : 0;
}

export async function fetchBasketballStandings(
  leagueId: number,
  season: string,
): Promise<BasketballTeamStats[]> {
  const startYear = Number.parseInt(season.slice(0, 4), 10);
  const historicalSeasons = Number.isFinite(startYear)
    ? Array.from(
        { length: Math.max(0, Math.min(startYear - 2022, 3)) },
        (_, index) => {
          const year = Math.min(startYear - index - 1, 2024);
          return `${year}-${year + 1}`;
        },
      ).filter(
        (value, index, values) =>
          value !== season && values.indexOf(value) === index,
      )
    : [];

  const planAvailableSeasons = historicalSeasons.filter(
    value => Number(value.slice(5)) <= 2024,
  );
  const candidates =
    currentSeasonUnavailable && startYear > 2024
      ? planAvailableSeasons
      : [season, ...historicalSeasons];

  for (const candidate of candidates) {
    try {
      const response = await get<unknown>(
        `/standings?league=${leagueId}&season=${encodeURIComponent(candidate)}`,
      );
      const stats = collectStandings(response).flatMap(row => {
        const team = row.team as { id?: number };
        const games = row.games as {
          played?: number;
          win?: { total?: number };
        };
        const points = row.points as
          | { for?: number; against?: number }
          | undefined;
        if (!team.id) return [];
        return [
          {
            id: team.id,
            played: numeric(games.played),
            wins: numeric(games.win?.total),
            pointsFor: numeric(points?.for),
            pointsAgainst: numeric(points?.against),
            season: candidate,
          },
        ];
      });
      if (stats.length) return stats;
    } catch (caught) {
      if (/rate limit/i.test((caught as Error).message)) throw caught;
      if (
        candidate === season &&
        startYear > 2024 &&
        /plan/i.test((caught as Error).message)
      ) {
        currentSeasonUnavailable = true;
        return fetchBasketballStandings(leagueId, season);
      }
      // Older season data may still be available when current-season access is restricted.
    }
  }
  return [];
}
