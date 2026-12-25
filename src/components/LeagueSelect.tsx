import type { League } from "../types";

interface Props { leagues: League[]; value: string; onChange: (code: string) => void }

export default function LeagueSelect({ leagues, value, onChange }: Props) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
    >
      {leagues.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
    </select>
  );
}
