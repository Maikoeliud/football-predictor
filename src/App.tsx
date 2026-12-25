import { useMemo, useState } from "react";
import LeagueSelect from "./components/LeagueSelect";
import MatchCard from "./components/MatchCard";
import BasketballView from "./components/BasketballView";
import { useCorners } from "./hooks/useCorners";
import { useLeaguePredictions } from "./hooks/useLeaguePredictions";
import { LEAGUES } from "./leagues";
import { createCornersModel } from "./model/corners";
import { createPoissonModel } from "./model/poisson";

export default function App() {
  const [sport, setSport] = useState<"football" | "basketball">("football");
  const [code, setCode] = useState(LEAGUES[0].code);
  const league = LEAGUES.find((l) => l.code === code)!;

  // Swap/tune models here
  const goalsModel = useMemo(() => createPoissonModel(), []);
  const cornersModel = useMemo(() => createCornersModel(), []);

  const { rows, leagueAvg, loading, error } = useLeaguePredictions(code, goalsModel, sport === "football");
  const corners = useCorners(league, cornersModel);

  return (
    <main className="mx-auto max-w-2xl p-4">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">{sport === "football" ? "⚽ Football Predictor" : "🏀 Basketball Predictor"}</h1>
        <div className="flex gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800" aria-label="Choose sport">
          <button onClick={() => setSport("football")} aria-pressed={sport === "football"} className="rounded-md px-3 py-1.5 text-sm font-medium aria-pressed:bg-white aria-pressed:shadow-sm dark:aria-pressed:bg-slate-950">Football</button>
          <button onClick={() => setSport("basketball")} aria-pressed={sport === "basketball"} className="rounded-md px-3 py-1.5 text-sm font-medium aria-pressed:bg-white aria-pressed:shadow-sm dark:aria-pressed:bg-slate-950">Basketball</button>
        </div>
        {sport === "football" && <LeagueSelect leagues={LEAGUES} value={code} onChange={setCode} />}
      </header>

      {sport === "basketball" ? <BasketballView /> : <>
      <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
        {corners.status === "ready" ? (
          <span className="text-green-600 dark:text-green-400">Corner predictions on (cached 24h)</span>
        ) : (
          <button
            onClick={corners.load}
            disabled={corners.status === "loading"}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-white disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900"
          >
            {corners.status === "loading" ? "Loading corners…" : "Load corners (~4 API-Football requests)"}
          </button>
        )}
        {corners.error && <span className="text-red-600 dark:text-red-400">{corners.error}</span>}
      </div>

      {loading && <p className="text-slate-500">Loading…</p>}
      {error && <p className="rounded-lg bg-red-100 p-3 text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}
      {!loading && !error && (
        <>
          <p className="mb-3 text-sm text-slate-500">
            Next {rows.length} matches · league average {leagueAvg.toFixed(2)} goals/team/game
          </p>
          <div className="space-y-3">
            {rows.map((r) => (
              <MatchCard
                key={r.fixture.id}
                {...r}
                corners={corners.predictFor(r.fixture.home.name, r.fixture.away.name)}
              />
            ))}
          </div>
        </>
      )}
      </>}
    </main>
  );
}
