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
| P2 engine + `?debug=1` overlay | done, tagged `p2-engine`, eval E2 green, sweep 47/47 clean |
| P3 PDP + Tier 1 + Tier 2 | not started — next up, and the phase that makes it demo-able |
| P4–P7 | not started |

## Stack and commands

Next.js 16 App Router, TypeScript, Tailwind v4, Vitest + Playwright.
`app/tokens.css` is the single palette file. Figtree throughout.

- `npm test` — typecheck → coverage → sweep → unit → e2e
- `npm run coverage` — prints the reachability report
- `npm run sweep` — regenerates `evals/sweep.md`, the L2 report: every product
  against every anchor the switcher offers, across all three profiles. Committed
  on purpose — a diff on it shows what a threshold change did to every sentence
  in the catalogue at once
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

## The engine, once over

`lib/engine` is pure, imports no React and never calls `Date.now()` or
`Math.random()` — that is what makes the eval layer cheap, and E2 asserts all
three statically. `evaluate({viewed, orders, profileId, anchorOverride?,
catalogue?})` returns one of the seven render states with its sentence, the
anchor and every candidate, all deltas, and a trace the overlay prints.

Read it as a pipeline: `eligibility` → `anchor` → `deltas` → `verdict` → `gate`,
with `language.ts` holding the naming and number rules and `lib/config.ts`
holding every tunable. The PDP at `/p/[productId]` is a **stub** — it exists so
the overlay has a host, and P3 replaces it wholesale.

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

### From P2

- **Axis salience is decided** — the open item in `architectureplan.md` §20 and
  `implementationplan.md` §12. Weights per garment type live in `lib/config.ts`
  and were tuned against the sweep. The one that looks odd is shirting:
  `structure` and `surface` sit above 2.0 while `weight` sits at 0.6, because a
  delta is normalised against its own legibility floor and an ordinal axis can
  never exceed a few multiples of one step. Without that, "15% heavier" beat "a
  full step stiffer" on a textured weave, which is the wrong sentence about a
  shirt.
- **Colour is capped and de-weighted** (`COLOUR_SALIENCE`, `COLOUR_NORMALISED_CAP`).
  It is the one axis the shopper can already see. Tone is worth saying — a photo
  lies about it — but "in grey rather than black" is not, and uncapped ΔE was
  winning a claim slot outright. Colour also has two modes: **tonal** below
  ΔE 25 ("a touch deeper and cooler"), **family** above it, which only ever
  renders as the colour-only shape *"Same cloth as …, in green rather than navy
  blue."*
- **`OWNED` resolves before eligibility.** Owning a garment needs no fabric data,
  and `edgecase.md` §8.3 requires it: buy the abstention product during the demo,
  view it again, and the answer is `OWNED`. The truth table governs the
  comparison path below that.
- **Caution is scoped by salience, not by a second list of garment types.** An
  axis the category does not turn on cannot raise a caution about it, so jeans
  (opacity salience 0.2) can never be called see-through while a tee (1.0) can.
- **The colour axis is dropped for stripes and checks, not for prints.** A logo
  printed on a solid ground still has a ground colour and Myntra names it; a
  striped shirt is two colours wearing one swatch. Derived from the listing title,
  because the payload carries no pattern flag — which is what a real pipeline
  would have to do too.
- **A6 is settled as `INVITE_NO_HISTORY`** and implemented: a wardrobe of only
  non-apparel has no history at all, because non-apparel is absent from the
  selector rather than filtered from it. `evals.md` A6 says `INVITE_NO_TYPE`; the
  truth table is normative. One test carries the reasoning if it needs reversing.
- **`evals.md` §4.3's ban on the bare word "you" cannot be read literally** — the
  document's own model sentences are *"the Levi's 501 you bought in March"*. What
  is banned is the body, so `lib/content-rules.ts` checks the phrases (`your
  size`, `fits you`, `your shape`) and the "name the anchor" rule stands.

## Open, unresolved

- **Percentages round to the nearest 5, which can overstate by up to 2.5
  points.** The Roadster against the Flying Machine computes to 23.0% and renders
  as *"25% lighter"*. Rounding **toward zero** instead would render 20% — every
  number becomes a floor, "at least this much lighter", which never overstates on
  a seller's listing; the cost is that a genuine 24.9% understates as 20%.
  `evals.md` §4.4's worked example (20.8% → 20%) is satisfied either way, so the
  document does not decide it. Recommended: round toward zero, because *"that is
  a conservative floor"* answers the room better than *"that is the nearest
  five"*. One line in `lib/engine/language.ts`, then re-run the sweep. **Raised
  27 Aug, awaiting Arvind.**
- **Two readings of the planning docs are implemented but unconfirmed.** Both are
  one-line reversals, and both are listed under the P2 decisions above: A6 as
  `INVITE_NO_HISTORY` rather than `INVITE_NO_TYPE`, and the bare word *"you"*
  treated as permitted while body phrases are banned.
- **The L2 sweep's R1 pass has not been done by a human.** R2 is automated and
  green on all 41 sentences; R1 — *is each sentence true given the mock data* —
  is a read of `evals/sweep.md` that only Arvind can sign off, and `evals.md` §9
  makes it a gate before the artefact is shown to anyone.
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
