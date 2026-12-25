# Football Predictor (React + TS + Tailwind)

1. `npm install`
2. `cp .env.example .env`; set FOOTBALL_DATA_KEY (football-data.org) and API_FOOTBALL_KEY (API-Sports, for corners and basketball)
3. `npm run dev` -> open the printed URL (restart the dev server after editing .env)

## Structure

- src/api/footballData.ts - all API calls + 15-min cache (swap provider here)
- src/model/poisson.ts - prediction model (implements `Model` in types.ts)
- src/hooks/useLeaguePredictions.ts - glue: fetch -> predict
- src/components/ - UI pieces
- src/leagues.ts - league list

## Corners (API-Football)

- Click "Load corners": ~4 requests per league, cached 24h in localStorage (free plan = 100 req/day).
- Free plans may not include the current season. If you see a "plan/season" error, set VITE_AF_SEASON to an allowed season.
- Team names differ between providers; extend ALIASES in src/utils/teamMatch.ts if a team shows no corners.
- Lines shown are set in src/model/corners.ts (`lines: [5, 9.5]`).

## Basketball (API-Basketball)

- Select Basketball and choose a date to load all games returned by API-Sports for that day.
- Win chances and projected scores use team points-for/against and wins from league standings; completed games are omitted.
- To respect API rate limits, forecasts are loaded for up to three leagues with the most games on that date. Historical standings are used when current-season access is unavailable.
- Basketball API coverage depends on the API-Sports subscription; the API_FOOTBALL_KEY is used for both API-Sports products.

## Easy enhancements

- New model: write a function matching `Model`, pass it in App.tsx
- New league: add to leagues.ts
- New data source: add a file in src/api/ returning TeamStats[] / Fixture[]
- Production: deploy a proxy (Cloudflare Worker) and set VITE_API_BASE
