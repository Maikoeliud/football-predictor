// football-data.org and API-Football name teams differently ("Wolverhampton Wanderers FC" vs "Wolves").
// Names are normalised, then aliased, then matched. Extend ALIASES if a team shows no corners.
const STOP = new Set(["fc","afc","cf","sc","ac","as","us","ssc","fsv","sv","vfb","vfl","tsg","rb","ud","cd","club","de","del","the","calcio"]);

const ALIASES: Record<string, string> = {
  "wolverhampton wanderers": "wolves",
  "bayern munchen": "bayern munich",
  "internazionale milano": "inter",
  "sporting clube portugal": "sporting",
};

export const normalize = (name: string): string => {
  const base = name
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .split(" ")
    .filter((t) => t && !STOP.has(t) && !/^\d+$/.test(t))
    .join(" ");
  return ALIASES[base] ?? base;
};

/** Find the best match for `name` in `list`: exact first, then token-subset (most specific wins). */
export function findTeam<T extends { name: string }>(name: string, list: T[]): T | null {
  const target = normalize(name);
  const exact = list.find((t) => normalize(t.name) === target);
  if (exact) return exact;

  const tt = new Set(target.split(" "));
  let best: T | null = null;
  let bestLen = 0;
  for (const t of list) {
    const tokens = normalize(t.name).split(" ");
    const subset = tokens.every((x) => tt.has(x)) || [...tt].every((x) => tokens.includes(x));
    if (subset && tokens.length > bestLen) { best = t; bestLen = tokens.length; }
  }
  return best;
}
