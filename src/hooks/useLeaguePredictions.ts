import { useEffect, useState } from "react";
import { fetchFixtures, fetchTeamStats } from "../api/footballData";
import type { Fixture, Model, Prediction } from "../types";

export interface Row {
  fixture: Fixture;
  prediction: Prediction | null;
}
interface State {
  rows: Row[];
  leagueAvg: number;
  loading: boolean;
  error: string | null;
}

export function useLeaguePredictions(
  code: string,
  model: Model,
  enabled = true,
): State {
  const [state, setState] = useState<State>({
    rows: [],
    leagueAvg: 0,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    if (!enabled) {
      setState({ rows: [], leagueAvg: 0, loading: false, error: null });
      return () => {
        cancelled = true;
      };
    }
    setState(s => ({ ...s, loading: true, error: null }));

    (async () => {
      try {
        const [stats, fixtures] = await Promise.all([
          fetchTeamStats(code),
          fetchFixtures(code),
        ]);
        const byId = new Map(stats.map(t => [t.id, t]));
        const games = stats.reduce((n, t) => n + t.played, 0);
        const goals = stats.reduce((n, t) => n + t.goalsFor, 0);
        const leagueAvg = games ? goals / games : 1.35;

        const rows = fixtures.map(fixture => {
          const h = byId.get(fixture.home.id);
          const a = byId.get(fixture.away.id);
          return {
            fixture,
            prediction: h && a ? model(h, a, leagueAvg) : null,
          };
        });
        if (!cancelled)
          setState({ rows, leagueAvg, loading: false, error: null });
      } catch (e) {
        if (!cancelled)
          setState({
            rows: [],
            leagueAvg: 0,
            loading: false,
            error: (e as Error).message,
          });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [code, model, enabled]);

  return state;
}
