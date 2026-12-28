# AGENTS.md

Imóveis Franca: scrapes real-estate listings of Franca-SP, caches them per site in Redis and serves a REST API plus a React frontend (`client/`). Two pnpm projects, root and `client/`, each with its own lockfile and no workspace.

## Commands

```bash
pnpm install && pnpm build   # build also installs client/, then runs tsc into dist/
pnpm demo                    # the real app with invented listings: no Redis, no scraping (needs the build)
pnpm lint                    # server and scripts; client/ has its own
pnpm test                    # Jest, no network; src/ outside sites/ must stay at 100% coverage
cd client && pnpm run lint && pnpm run test:coverage && pnpm run build
pnpm screenshots             # README images, against a running `pnpm demo`
```

CI (`ci.yml`) runs lint, client coverage, build and backend coverage. Run the same before a PR.

Use `pnpm demo` for UI work. `pnpm start` scrapes all 162 enabled searches at boot (`src/index.ts`), so never run it just to look at a screen.

## Map

- `src/server.ts`: Express app, rate limit, static files, SPA fallback, shutdown
- `src/imoveis.ts`: `generateList`, the pipeline (cache, scrape, sanitize, dedupe, mark below average, filter, sort)
- `src/query.ts`: parses filters; `getQuantizedParams` is the only thing that reaches the cache key
- `src/infra/`: shared Chromium, Redis, per-site cache, single-flight, rate limit
- `src/sites/<name>.ts`: one provider each, registered in `src/sites/index.ts`; shared parsers in `platforms/`
- `client/src/Home.tsx`: page state and layout; `hooks/useSearchState.ts` keeps the search in the URL
- `scripts/demo.ts`, `demo-data.ts`: demo server; it replaces only the cache layer
- `docs/provedores.md`: portal limits and every site already evaluated. Read it before adding or "fixing" a provider

## Adding a provider

1. Check `docs/provedores.md` and look for the platform in `src/sites/platforms/`.
2. Create `src/sites/<name>.ts`, register it, and add a test in `__tests__/` with a piece of its real HTML.
3. Site names are cache keys and filter values: keep them unique and stable.

## Gotchas

- A new query parameter must not enter the cache key unless some site's `translateParams` uses it. Each new key costs a full scrape.
- `params` and `payload` of a site are module objects shared by concurrent requests: copy, never mutate.
- Unknown numbers arrive as `0` or `NaN`. Sorting and averages must treat them as "unknown", not as cheapest.
- `GET /healthz` stays free of Redis, and the API must answer when Redis is down.
- Keep the 60 requests/min limit on `/api`: a cache miss starts dozens of requests to third parties.
- Listings with an empty `tipoImovel` pass the type filter on purpose.
- The "Abaixo da Média" rule (`src/below-average.ts`) is a product decision of the owner: R$/m² at least 10% below the median of the same neighbourhood, property type and purpose, with 3 different listings or more, computed before the filters. Do not change it on your own.
- Tests never touch the network. Demo listings and names are invented: do not attribute fake ads to real agencies.
- A push to `master` publishes the Docker image to GHCR (`deploy.yml`).
- cheerio 1.2.0 still asks for domutils 3, which has no patched release. `pnpm.overrides` gives it domutils 4 and `patches/` puts back the `isTag` export that css-select and cheerio-select expect. Drop both when cheerio moves to domutils 4.
- `.gitleaksignore` and `.trivyignore` hold scanner exceptions. Never commit `.env` or secrets.

<!-- base-actions-main-policy -->
## GitHub Actions — padrão obrigatório (@main)

- Referencie as actions internas sempre pelo branch, nunca por SHA:
  - `uses: juninmd/base-actions/<action>@main`
  - `uses: juninmd/base-actions/.github/workflows/<arquivo>.yml@main`
- Não fixe `@<sha>` em `juninmd/base-actions`: a atualização é centralizada no
  `main` e passa a valer no próximo run.
- PRs cujos checks não iniciam por billing/spending limit são mesclados pelo bot central
  `juninmd/base-actions/.github/workflows/auto-merge-billing-blocked.yml`.
  Para impedir o merge automático de um PR, aplique a label `do-not-merge`.
