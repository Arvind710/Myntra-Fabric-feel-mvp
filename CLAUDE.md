# Feels Like — working context

A high-fidelity interactive mock of the Myntra app, built to present to Myntra
leadership as part of a wishlist-conversion assignment. Deadline **4 September
2026, 3:59 PM IST**.

The feature is a fabric-and-feel counterpart to Myntra's size recommendation:
*"20% lighter than the Levi's you bought in March."*

It is a **pitch artefact, not a product** — no backend, no model, all data
mocked. Visual fidelity to the real Myntra app is the primary success
criterion, because the audience uses that app daily.

## Read these first, in order

1. `Docs/context.md` — every locked decision with its reasoning, the effort
   estimates, and the build decomposition. Start here.
2. `Docs/problemstatement.md` → `architectureplan.md` → `edgecase.md` →
   `evals.md` → `implementationplan.md` — the five planning documents, written
   in that sequence before any code. Nothing gets built ahead of them.
3. `Docs/reference-capture.md` — verified Myntra UI facts. **Supersedes any
   reconstructed value elsewhere in the repo.**

`Docs/PROJECT.md` is upstream research. `Docs/gemini-code-*.txt` is superseded
and kept for provenance only.

## Where the build stands

Working from `Docs/implementationplan.md`, eight phases. Every phase exit is
tagged.

| Phase | State |
|---|---|
| P0 scaffold + pipeline | done, tagged `p0-scaffold`, eval E0 green |
| P1 data + catalogue | done, tagged `p1-data`, eval E1 green, coverage 23/23 |
| P2 engine + `?debug=1` overlay | not started — next up |
| P3–P7 | not started |

## Stack and commands

Next.js 16 App Router, TypeScript, Tailwind v4, Vitest + Playwright.
`app/tokens.css` is the single palette file. Figtree throughout.

- `npm test` — typecheck → coverage → unit → e2e
- `npm run coverage` — prints the reachability report
- `npm run fetch:catalogue` — the only thing that touches the network, run by hand

Live at **https://myntra-fabric-mvp.vercel.app** (Vercel project
`myntra-fabric-mvp`). Push to `main` deploys to production unattended, so
`main` must always be demo-able — if it does not run, it does not merge.
The URL is fixed and goes into the deck once; do not rename the project.

Run E2E against production with:
`EVAL_BASE_URL=https://myntra-fabric-mvp.vercel.app npm run test:e2e`

## The seam that matters

`data/catalogue.generated.ts` (what Myntra publishes, fetched and frozen) is
kept separate from `data/fabric.ts` (what the feature predicts, authored).

**That seam is the pitch.** Everything above it is Myntra's existing
infrastructure; everything below it is the proposal. Do not blur them.

## Decisions made during the build, beyond the planning docs

- `MEMORY_HORIZON_MONTHS = 18`, confirmed against the seeded history — Levi's at
  14 and 4 months inside, Flying Machine at 26 outside.
- 15 products, not the planned 10. The coverage matrix and golden cases A1–A14
  cannot all be reached with 10.
- `Product.colourwayOf` added — the PDP variant strip and the "same product,
  different colourway" anchor rule both need it.
- **Landscape is refused, not reflowed.** The prototype shows *"Rotate your
  device"* rather than having a landscape layout, because Myntra's app is
  portrait-locked and inventing a landscape screen is the one thing a fidelity
  prototype must not do. The CSS query is scoped by `pointer: coarse` **and**
  `orientation: landscape` **and** `max-height: 600px` — all three matter, and
  it must not be simplified to a width or orientation check.
- **The abstention product is Wrangler Men Relaxed Fit jeans, style 21895036.**
  Myntra publishes no composition string at all for it — `Fabrics: Cotton` and
  nothing else — so the feature staying silent is grounded in genuinely missing
  data rather than staged. Do not swap in a different jeans SKU without checking
  the replacement also lacks a composition.

## Open, unresolved

- `evals.md` A6 says a wardrobe of only non-apparel → `INVITE_NO_TYPE`;
  `edgecase.md` §3 row 3 implies `INVITE_NO_HISTORY`. Going with
  `INVITE_NO_HISTORY` — the truth table is normative — unless Arvind says
  otherwise.
- **Reach is unquantified.** The feature needs a kept, same-garment-type,
  same-profile order within 18 months, and no document says what share of PDP
  views that covers. `problemstatement.md` quantifies reach everywhere else
  (14% / 34%), so the deck will look inconsistent without a figure here.

## Framing, when writing anything that reaches leadership

Never describe the feature as "basically a frontend job." Name the **prediction
layer** first, unprompted, then show most of it already exists: *"The expensive
half is built. What's missing is the sentence."*

The real work is producing six calibrated tactile axes with per-axis confidence
across the catalogue — an ML and data problem, plausibly a quarter. Myntra's
live PDP carries only `80% Premium Cotton, 17% Polyester & 3% Elastane`: fibre,
not hand. The only tactile field anywhere in Myntra's PDP payload is
`Stretch: Stretchable`, a binary. Calling a data problem a UI problem invites
"you haven't thought about the hard part." Full decomposition table in
`Docs/context.md` §15.

## Not in this repo

`Docs/ss/` is gitignored — 20 reference screenshots of the real Myntra app
containing real account data (name, address, order history). They are present in
the working tree on Arvind's machine but are not tracked and never leave it, and
the build's visual fidelity depends on them. Read them when matching a screen;
never commit them, copy them out of the repo, or paste their contents anywhere
that leaves this machine.

The repo is **private** on purpose: the prototype uses Myntra's own catalogue
imagery, justified as an internal pitch of a Myntra feature to Myntra. A public
repo would be redistribution beyond that. Same reasoning drives the `robots.txt`
disallow and `noindex` on the deployment. Do not make it public.
