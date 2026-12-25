import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchTeamCorners, getCachedCorners } from "../api/apiFootball";
import { findTeam } from "../utils/teamMatch";
import type { CornerPrediction, CornersModel, League, TeamCorners } from "../types";

type Status = "idle" | "loading" | "ready" | "error";

export function useCorners(league: League, model: CornersModel) {
  const [state, setState] = useState<{ status: Status; teams: TeamCorners[]; error: string | null }>({
    status: "idle", teams: [], error: null,
  });
  const active = useRef(league.code);
  active.current = league.code;

  // On league change: use the 24h cache if present (free), otherwise wait for the user to click.
  useEffect(() => {
    const cached = getCachedCorners(league);
    setState(cached ? { status: "ready", teams: cached, error: null } : { status: "idle", teams: [], error: null });
  }, [league]);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, status: "loading", error: null }));
    try {
      const teams = await fetchTeamCorners(league);
      if (active.current === league.code) setState({ status: "ready", teams, error: null });
    } catch (e) {
      if (active.current === league.code) setState({ status: "error", teams: [], error: (e as Error).message });
    }
  }, [league]);

  const avg = useMemo(() => {
    const played = state.teams.reduce((n, t) => n + t.played, 0);
    const corners = state.teams.reduce((n, t) => n + t.cornersFor, 0);
    return played ? corners / played : 5;
  }, [state.teams]);

  const predictFor = useCallback(
    (homeName: string, awayName: string): CornerPrediction | null => {
      if (state.status !== "ready") return null;
      const h = findTeam(homeName, state.teams);
      const a = findTeam(awayName, state.teams);
      return h && a ? model(h, a, avg) : null;
    },
    [state.status, state.teams, model, avg]
  );

  return { status: state.status, error: state.error, load, predictFor };
}
