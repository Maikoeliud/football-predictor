import type { League, TeamCorners } from "../types";

// Dev: Vite proxy at /af. Prod: set VITE_AF_BASE to your proxy URL.
const BASE: string = import.meta.env.VITE_AF_BASE ?? "/af";
const SAMPLE_MATCHES = 60;       // recent finished matches used per league (60 => 3 detail calls)
const CHUNK = 20;                // API-Football allows up to 20 ids per request
const TTL_MS = 24 * 60 * 60 * 1000; // free plan = 100 req/day, so cache for a day

export function seasonFor(league: League): number {
  const forced = Number(import.meta.env.VITE_AF_SEASON);
  if (forced) return forced;
  const now = new Date();
  const y = now.getFullYear();
  return league.calendarYearSeason || now.getMonth() >= 6 ? y : y - 1;
}

async function af<T>(path: string): Promise<T[]> {
  const res = await fetch(BASE + path);
  if (res.status === 429) throw new Error("API-Football rate/daily limit reached. Try later.");
  if (!res.ok) throw new Error(`API-Football error ${res.status}`);
  const json = (await res.json()) as { errors?: unknown; response: T[] };
  const errs = json.errors && typeof json.errors === "object" ? Object.values(json.errors as Record<string, string>) : [];
  if (errs.length) throw new Error(errs.join(" ")); // e.g. "Free plans do not have access to this season"
  return json.response;
}

interface RawFixture { fixture: { id: number; date: string } }
interface RawDetail {
  teams: { home: { id: number; name: string }; away: { id: number; name: string } };
  statistics: { team: { id: number }; statistics: { type: string; value: number | string | null }[] }[];
}

const cornersOf = (d: RawDetail, teamId: number): number | null => {
  const block = d.statistics.find((s) => s.team.id === teamId);
  const v = block?.statistics.find((x) => x.type === "Corner Kicks")?.value;
  return v === null || v === undefined ? null : Number(v);
};

const cacheKey = (l: League) => `af:corners:${l.code}:${seasonFor(l)}`;

export function getCachedCorners(league: League): TeamCorners[] | null {
  try {
    const raw = localStorage.getItem(cacheKey(league));
    if (!raw) return null;
    const { at, teams } = JSON.parse(raw) as { at: number; teams: TeamCorners[] };
    return Date.now() - at < TTL_MS ? teams : null;
  } catch { return null; }
}

/** ~1 list call + ceil(SAMPLE/20) detail calls per league. */
export async function fetchTeamCorners(league: League): Promise<TeamCorners[]> {
  if (!league.afId) throw new Error("No API-Football league id configured for this league.");
  const season = seasonFor(league);

  const finished = await af<RawFixture>(`/fixtures?league=${league.afId}&season=${season}&status=FT`);
  if (!finished.length) throw new Error(`No finished matches for season ${season} yet.`);

  const ids = finished
    .sort((a, b) => b.fixture.date.localeCompare(a.fixture.date))
    .slice(0, SAMPLE_MATCHES)
    .map((f) => f.fixture.id);

  const totals = new Map<number, TeamCorners>();
  const add = (id: number, name: string, forC: number, againstC: number) => {
    const t = totals.get(id) ?? { id, name, played: 0, cornersFor: 0, cornersAgainst: 0 };
    t.played += 1; t.cornersFor += forC; t.cornersAgainst += againstC;
    totals.set(id, t);
  };

  for (let i = 0; i < ids.length; i += CHUNK) {
    const details = await af<RawDetail>(`/fixtures?ids=${ids.slice(i, i + CHUNK).join("-")}`);
    for (const d of details) {
      const h = cornersOf(d, d.teams.home.id);
      const a = cornersOf(d, d.teams.away.id);
      if (h === null || a === null) continue; // no corner data for this match
      add(d.teams.home.id, d.teams.home.name, h, a);
      add(d.teams.away.id, d.teams.away.name, a, h);
    }
  }

  const teams = [...totals.values()];
  if (!teams.length) throw new Error("No corner statistics returned (coverage may be missing for this league).");
  try { localStorage.setItem(cacheKey(league), JSON.stringify({ at: Date.now(), teams })); } catch { /* ignore */ }
  return teams;
}
