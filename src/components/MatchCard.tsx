import type { CornerPrediction, Fixture, Prediction } from "../types";

const pct = (x: number) => Math.round(x * 100);

function Chip({ label, value }: { label: string; value: number }) {
  const strong = value >= 0.6;
  return (
    <span className={`rounded-full px-2 py-1 ${strong ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>
      {label}: <b>{pct(value)}%</b>
    </span>
  );
}

interface Props { fixture: Fixture; prediction: Prediction | null; corners?: CornerPrediction | null }

export default function MatchCard({ fixture, prediction: p, corners }: Props) {
  const date = new Date(fixture.date).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
  const pickName = p ? { home: fixture.home.name, away: fixture.away.name, draw: "Draw" }[p.pick] : "";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex justify-between font-semibold">
        <span>{fixture.home.name}</span>
        <span>{fixture.away.name}</span>
      </div>
      <div className="mt-1 text-xs text-slate-500">{date}</div>

      {!p ? (
        <div className="mt-2 text-sm text-slate-500">Not enough data for this match.</div>
      ) : (
        <>
          <div className="my-3 flex h-2 overflow-hidden rounded-full">
            <div className="bg-green-500" style={{ width: `${pct(p.homeWin)}%` }} />
            <div className="bg-slate-400" style={{ width: `${pct(p.draw)}%` }} />
            <div className="bg-blue-500" style={{ width: `${pct(p.awayWin)}%` }} />
          </div>
          <div className="flex justify-between text-sm">
            <span>Home {pct(p.homeWin)}%</span>
            <span>Draw {pct(p.draw)}%</span>
            <span>Away {pct(p.awayWin)}%</span>
          </div>
          <div className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Pick: <b>{pickName}</b> · Likely score {p.likelyScore} · xG {p.homeXg.toFixed(1)}–{p.awayXg.toFixed(1)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            xG attack/defence · Home attack {p.xgBreakdown.homeAttack.toFixed(2)} × away defence {p.xgBreakdown.awayDefence.toFixed(2)}
            · Away attack {p.xgBreakdown.awayAttack.toFixed(2)} × home defence {p.xgBreakdown.homeDefence.toFixed(2)}
          </div>
          <div className="mt-2 text-xs font-medium text-slate-500">Goal markets</div>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <Chip label="Over 1.5" value={p.over15} />
            <Chip label="Over 2.5" value={p.over25} />
            <Chip label="Over 3.5" value={p.over35} />
            <Chip label="Both score" value={p.btts} />
          </div>
          <div className="mt-2 text-xs font-medium text-slate-500">Double chance</div>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <Chip label="1X" value={p.doubleChance.homeOrDraw} />
            <Chip label="12" value={p.doubleChance.homeOrAway} />
            <Chip label="X2" value={p.doubleChance.drawOrAway} />
          </div>
          <div className="mt-2 text-xs text-slate-600 dark:text-slate-300">
            BTTS + outcome · Home <b>{pct(p.bttsHomeWin)}%</b> · Draw <b>{pct(p.bttsDraw)}%</b> · Away <b>{pct(p.bttsAwayWin)}%</b>
          </div>
          <div className="mt-2 text-xs text-slate-600 dark:text-slate-300">
            Top exact scores: {p.exactScores.map((s) => `${s.score} ${pct(s.probability)}%`).join(" · ")}
          </div>
          {corners && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              {corners.overUnder.map((o) => (
                <span key={o.line} className="rounded-full bg-slate-100 px-2 py-1 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  Corners {o.line}: <b>O {pct(o.over)}%</b> / <b>U {pct(o.under)}%</b>
                </span>
              ))}
              <span className="text-slate-500">
                Exp. {corners.expectedTotal.toFixed(1)} · Likely total {corners.exactTotals[0]?.total ?? 0}
                ({pct(corners.exactTotals[0]?.probability ?? 0)}%)
              </span>
              <span className="text-slate-500">
                Top totals: {corners.exactTotals.map((x) => `${x.total} (${pct(x.probability)}%)`).join(", ")}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
