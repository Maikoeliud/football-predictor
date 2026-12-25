import { useEffect, useState } from "react";
import { fetchBasketballGames, fetchBasketballStandings, type BasketballFixture, type BasketballTeamStats } from "../api/basketball";
import { predictBasketball, type BasketballPrediction } from "../model/basketball";

interface GameRow {
  fixture: BasketballFixture;
  prediction: BasketballPrediction | null;
}

function localDateInputValue(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export default function BasketballView() {
  const [date, setDate] = useState(() => localDateInputValue(new Date()));
  const [rows, setRows] = useState<GameRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const games = await fetchBasketballGames(date);
        const competitions = new Map<string, { league: BasketballFixture["league"]; gameCount: number }>();
        for (const game of games) {
          const key = `${game.league.id}:${game.league.season}`;
          const current = competitions.get(key);
          competitions.set(key, { league: game.league, gameCount: (current?.gameCount ?? 0) + 1 });
        }

        const standingsByCompetition = new Map<string, BasketballTeamStats[]>();
        const prioritizedCompetitions = [...competitions]
          .sort(([, first], [, second]) => second.gameCount - first.gameCount)
          .slice(0, 3);
        for (const [key, { league }] of prioritizedCompetitions) {
          try {
            standingsByCompetition.set(key, await fetchBasketballStandings(league.id, league.season));
          } catch (caught) {
            if (/rate limit/i.test((caught as Error).message)) break;
          }
        }

        const nextRows = games.map((fixture) => {
          const stats = standingsByCompetition.get(`${fixture.league.id}:${fixture.league.season}`) ?? [];
          const home = stats.find((team) => team.id === fixture.home.id);
          const away = stats.find((team) => team.id === fixture.away.id);
          const prediction = home && away ? predictBasketball(home, away) : null;
          return { fixture, prediction };
        });
        if (!cancelled) setRows(nextRows);
      } catch (caught) {
        if (!cancelled) setError((caught as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [date]);

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h2 className="font-semibold">Games by date</h2>
          <p className="mt-1 text-sm text-slate-500">All games for the date; forecasts for up to three leagues within API rate limits</p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <span className="text-slate-500">Date</span>
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="rounded-md border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
        </label>
      </div>

      {loading && <p className="text-sm text-slate-500">Loading basketball games and standings…</p>}
      {error && <p role="alert" className="rounded-lg bg-red-100 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}
      {!loading && !error && rows.length === 0 && <p className="text-sm text-slate-500">No basketball games found for this date.</p>}
      {!loading && !error && rows.length > 0 && (
        <>
          <p className="mb-3 text-sm text-slate-500">{rows.length} games</p>
          <div className="space-y-3">
            {rows.map((row) => {
              const dateLabel = new Date(row.fixture.date).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
              const prediction = row.prediction;
              return (
                <article key={row.fixture.id} className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span>{row.fixture.league.name}</span>
                    <time dateTime={row.fixture.date}>{dateLabel}</time>
                  </div>
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 font-semibold">
                    <span className="text-right">{row.fixture.home.name}</span>
                    <span className="whitespace-nowrap text-lg tabular-nums">{prediction ? `${prediction.homeScore} – ${prediction.awayScore}` : "vs"}</span>
                    <span>{row.fixture.away.name}</span>
                  </div>
                  {prediction ? (
                    <>
                      <div className="mt-3 flex h-2 overflow-hidden rounded-full" aria-label={`Win chance: ${Math.round(prediction.homeWin * 100)} percent home, ${Math.round(prediction.awayWin * 100)} percent away`}>
                        <div className="bg-emerald-500" style={{ width: `${prediction.homeWin * 100}%` }} />
                        <div className="bg-orange-400" style={{ width: `${prediction.awayWin * 100}%` }} />
                      </div>
                      <div className="mt-2 flex flex-wrap justify-between gap-2 text-sm text-slate-600 dark:text-slate-300">
                        <span>{row.fixture.home.name} {Math.round(prediction.homeWin * 100)}% · {row.fixture.away.name} {Math.round(prediction.awayWin * 100)}%</span>
                        <span>Pick: <b>{prediction.pick === "home" ? row.fixture.home.name : row.fixture.away.name}</b> · Total: <b>{prediction.total} pts</b></span>
                      </div>
                      {prediction.basedOnSeason !== row.fixture.league.season && <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">Using historical {prediction.basedOnSeason} standings; current season is unavailable on this API plan.</p>}
                    </>
                  ) : <p className="mt-2 text-xs text-slate-500">Prediction unavailable for this league on the current API plan.</p>}
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}