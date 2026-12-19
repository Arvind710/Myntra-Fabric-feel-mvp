# Development notes

The working README from the build (the feature was then called Feels Like). The project overview is in [`README.md`](../README.md).

A prototype of a fabric-feel prediction layer inside the Myntra app, built to be
shown to leadership. The planning that governs it is in `Docs/` — read
`Docs/implementationplan.md` first; everything here is executing that plan.

Private repository. It uses Myntra's own catalogue imagery on the reasoning that
this is an internal pitch of a Myntra feature to Myntra
(`Docs/architectureplan.md` §16).

## Running it

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build — every route prerenders |
| `npm test` | Typecheck, then the unit evals, then the E2E evals |
| `npm run test:unit` | Vitest — engine and token evals |
| `npm run test:e2e` | Playwright — builds, serves on :3100, runs against it |
| `npm run coverage` | Prints the coverage report — is every render state reachable from the seed data? |
| `npm run fetch:catalogue` | Re-pulls the catalogue from Myntra. The only thing here that touches the network, run by hand |
| `npm run lint` | ESLint |

`npm run test:e2e` runs against a production build by default. To point it at the
deployed URL instead:

```bash
EVAL_BASE_URL=https://myntra-fabric-mvp.vercel.app npm run test:e2e
```

## Shape

```
app/            routes — the twelve screens
  tokens.css    the palette. One file. Every colour goes through it
components/     shell/ (Myntra chrome) · feature/ (the engine's UI) · primitives/
lib/engine/     the feature. Pure, no React import, unit-testable in isolation
lib/store/      session state
lib/coverage.ts is every render state reachable from the seed data?
data/
  catalogue.generated.ts  what Myntra publishes. Fetched, frozen, never edited
  fabric.ts               what the feature predicts. Authored, and says so
  products.ts             the join between them — the seam is the pitch
  orders.ts               the wardrobe
  epoch.ts                every date is an offset from one fixed instant
scripts/        fetch-catalogue.mjs · coverage.ts
tests/unit/     Vitest
tests/e2e/      Playwright
```

## How it ships

**Production: https://myntra-fabric-mvp.vercel.app** — stable from day one, goes
into the deck once, never changes (`Docs/architectureplan.md` §16).

Push to `main` → Vercel builds → that URL updates. Branches get
preview URLs. `main` is always demo-able; if it does not run, it does not merge.

Each phase ends deployed, ends with its eval green, and is tagged — `p0-scaffold`,
`p1-data`, and so on — so there is always a known-good commit to roll back to.

## Phase status

| Phase | State |
|---|---|
| P0 Scaffold and deployment pipeline | done — eval E0 green |
| P1 Data model and seed catalogue | done — eval E1 green, 23/23 states reachable |
| P2 Engine and debug overlay | next |
| P3 PDP · Tier 1 · Tier 2 ★ | |
| P4 The spine | |
| P5 Breadth | |
| P6 Hardening | |
| P7 Rehearsal and release | |
