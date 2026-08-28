# implementationplan.md — Feels Like

Document 5 of 5. The last one before code. Follows `problemstatement.md` → `architectureplan.md` → `edgecase.md` → `evals.md`.

**Deadline: 4 September 2026, 3:59 PM IST.** Today is 27 August. `PROJECT.md` §17 also has the deck unbuilt, interviews not started and the discovery engine not built — so **the build cannot consume the whole window.** This plan targets a demo-able artefact by **2 September**, leaving two days for the deck and rehearsal.

---

## 1. Three rules that govern every phase

| # | Rule |
|---|---|
| **I1** | **Every phase ends deployed.** Push to `main`, Vercel builds, the URL works. No phase ends on a local branch (`architectureplan.md` §16) |
| **I2** | **Every phase ends with a passing eval.** The eval is named in the phase and drawn from `evals.md`. A phase is not done because the code exists; it is done because its eval is green |
| **I3** | **`main` is always demo-able.** From Phase 3 onward there is always something worth showing. If a change breaks the rehearsed path, it does not merge |

**Tag at every phase exit** — `p0-scaffold`, `p1-data`, … — so there is always a known-good commit to roll back to.

---

## 2. Sequence and dependency

```
P0 scaffold ──▶ P1 data ──▶ P2 engine ──▶ P3 PDP + feature ★ DEMO-ABLE
                                │                │
                                │                ▼
                                └──────────▶ P4 spine (home→checkout→orders)
                                                 │
                                                 ▼
                                            P5 breadth (wishlist·orders·profile·listing·search)
                                                 │
                                                 ▼
                                            P6 hardening ──▶ P7 rehearsal & release
```

**The ordering is deliberate: the money shot comes third, not last.** After P3 the PDP with a working verdict exists and can be shown to anyone. Everything after that is breadth and safety. If the schedule collapses, the thing that matters already exists.

| Phase | Days | Target date |
|---|---|---|
| P0 Scaffold + pipeline | 0.5 | 27 Aug |
| P1 Data model + catalogue | 0.75 | 28 Aug |
| P2 Engine + debug overlay | 1.5 | 28–29 Aug |
| **P3 PDP + Tier 1 + Tier 2** | **1.5** | **29–30 Aug** ★ |
| P4 The spine | 1.5 | 30–31 Aug |
| P5 Breadth | 1.0 | 1 Sep |
| P6 Hardening | 0.75 | 1–2 Sep |
| P7 Rehearsal + release | 0.5 | 2 Sep |

---

## 3. P0 — Scaffold and deployment pipeline

**Goal:** a live URL with Myntra's design tokens in it, before any feature work.

**Work**
- `create-next-app` — App Router, TypeScript, Tailwind
- Token layer from `architectureplan.md` §11.1 as CSS custom properties + Tailwind theme extension. **One file.** Every later colour reference goes through it
- Figtree via `next/font/google`, Regular + Bold, Myntra's own fallback stack (`reference-capture.md` §2)
- Device frame: full-bleed under 640px, 390×844 centred frame above (`architectureplan.md` §12)
- `robots.txt` disallow + `noindex` meta
- Vitest and Playwright installed, both wired to `npm test`
- `vercel link`, connect the GitHub repo, confirm push-to-deploy
- A `/_specimen` route rendering every token, both type weights and the full grey ramp — **dev-only, removed at P7**

**Definition of done:** pushing to `main` produces a working public URL without manual intervention.

> ### ✅ Eval E0 — pipeline and tokens
> - `evals.md` §6.1 token conformance, run against `/_specimen`: every colour traceable to the verified palette; Figtree loading in both weights
> - Build green, no TypeScript errors
> - **A commit pushed to `main` appears at the production URL unattended**
> - Device frame renders correctly at 375px, 390px, 768px, 1440px

**Risk:** low. **Cut option:** none — this is the foundation.

---

## 4. P1 — Data model and seed catalogue

**Goal:** the mock world, typed and complete, before anything reads it.

**Work**
- Types from `architectureplan.md` §6 exactly: `AxisId`, `Confidence`, `Provenance`, `AxisValue`, `FabricProfile`, `ConstructionBand`, `ColourProfile`, `Product`, `Order`, `OrderStatus`
- **10 products**, each with a `demoRole` per `architectureplan.md` §10 — denim hero, knit tee, hoodie, shirt, colour-critical, **abstention product**, plus breadth
- **Wardrobe orders** — a realistic Indian shopper history that must contain, because `evals.md` §5.4 requires each state to be reachable:
  - ≥1 `delivered` in each hero garment type
  - ≥1 `refund-credited` (a return) — visible in Orders, structurally excluded
  - ≥1 `cancelled`
  - ≥1 `in-transit`
  - ≥1 order attributed to **a different profile**
  - ≥1 **repeat purchase** of the same product
  - ≥1 **non-apparel** item (a trimmer or similar — the real history has these)
  - ≥1 garment **older than `MEMORY_HORIZON_MONTHS`**
- **Dates from a fixed epoch.** `EPOCH = 2026-08-27`, all order dates expressed as offsets from it. `Date.now()` appears nowhere in `data/` (`edgecase.md` §9)
- Image fetch script: pull from `assets.myntassets.com` at build time into `/public/images`, never hotlinked (`reference-capture.md` §7)
- LAB values precomputed for every colour, so the engine never converts at runtime

**Definition of done:** the data compiles, and a script proves every required state is reachable.

> ### ✅ Eval E1 — data integrity
> - TypeScript compiles with no `any` in `data/`
> - **Coverage script** asserts every `evals.md` §5.4 state is reachable from the seed data. *If a state is unreachable, the catalogue is wrong, not the eval*
> - Static check: no `Date.now()`, no `Math.random()` in `data/` or `lib/`
> - Every product image resolves locally; no remote URLs in the bundle
> - Every `Order.productId` resolves to a real product

**Risk:** medium — this is where "the catalogue can't produce a caution verdict" gets discovered. Finding it here is cheap; finding it in P3 is not.

**Cut option:** 10 products → 7. Never cut the abstention product or the returned order.

---

## 5. P2 — The engine, and the overlay that makes it inspectable

**Goal:** `lib/engine` complete, pure, deterministic and provably correct.

**Work**
- `eligibility.ts` — ≥2 axes at ≥ `medium` (`architectureplan.md` §7.1)
- `anchor.ts` — the five-step rule: profile → garment type → memory horizon → memory strength → most similar (`context.md` §3). Deterministic tie-break by order id
- `deltas.ts` — signed percentages, ordinal steps, ΔE in LAB. **Confidence carries forward as the minimum of the pair — it never launders itself**
- `verdict.ts` — salience ranking, hard cap of two claims, three shapes, number formatting per `edgecase.md` §6.3
- `gate.ts` — four conditions, then the invite-or-silence truth table (`edgecase.md` §3)
- **`?debug=1` overlay, built in this phase, not after** (`evals.md` §8): anchor chosen and why, per-axis delta and confidence, axes used, gate pass/fail reason
- Sweep script emitting the Markdown report (`evals.md` §5.1)

**Constraint:** no React import anywhere in `lib/engine`. That is what makes the whole eval layer cheap.

> ### ✅ Eval E2 — the engine, and it must be 100%
> - **`evals.md` §4.1** — all 14 anchor golden cases A1–A14
> - **`evals.md` §4.2** — all six rows of the truth table, *including the three silent rows, which are the ones that regress invisibly*
> - **`evals.md` §4.3** — every content rule: claim count, banned evaluatives, banned absolutes, confidence floor, anchor named, short name only, no body reference, no durability claim
> - **`evals.md` §4.4** — number formatting, all eight cases
> - **`evals.md` §4.5** — determinism: byte-identical across 100 runs; static check for `Math.random` / `Date.now` in `lib/engine`
> - **Sweep generated**, and reviewed for R1 (true) and R2 (clean language) at **100%**. R3 and R4 wait for P3, where sentences can be judged in situ

**Risk:** highest in the build. This is where thresholds get tuned and where "technically valid but reads badly" surfaces.

**Cut option:** none. This is the feature.

---

## 6. P3 — PDP, Tier 1, Tier 2 ★ the artefact becomes demo-able

**Goal:** the screen leadership will look at longest, with the feature in it.

**Work**
- PDP as a **widget list** in the captured order (`reference-capture.md` §21), so the "one new widget" claim is visible in the artefact's own shape
- Chrome: PDP top bar variant · image gallery with `Rising Star` ribbon and rating pill · three-button action row · title (bold brand + regular name) · price block with the pink `54% OFF!` ribbon tag · MEGA DEAL card · colour variant strip
- Size block: `Select Size` + `Size Chart ›` · chip states — selected (dark fill, lavender ring), available, disabled (greyed and struck), `1 left` in orange
- **Tier 1** below the size chips (`architectureplan.md` §8.1, corrected at P7 — that is where Myntra puts its size *verdict*). **Violet, never pink.** Renders without a size selected
- **Tier 2** bottom sheet mirroring the size-recommendation explainer element for element (`architectureplan.md` §8.2): opening pill · profile switcher · prose paragraph · diverging bars · evidence rows with violet icon tiles · `Generated By AI` · helpfulness question · full-width pink dismiss
- Anchor switcher using the app's own profile-switcher control
- Diverging bars: zero at the owned garment, ≤3 rows, never normalised, never a radar. Colour swatch pair **always accompanied by tone words**
- Invite states — `INVITE_NO_HISTORY` and `INVITE_NO_TYPE` — styled as the lavender `Try Size Finder` card is
- `CONTENT_GROUPS`: Product Details · Size & Fit · Material & Care
- `ErrorBoundary` around the feature, styled as absence

> ### ✅ Eval E3 — feature fidelity, the strictest checks in the project
> - **`evals.md` §6.3** in full — Tier 1 in the exact slot; renders with no size selected; Tier 2 element-for-element against the captured sheet; switcher uses the native control; bars never normalised, never a radar
> - **`evals.md` §6.2** — PDP line-by-line against `reference-capture.md` §21
> - **`evals.md` §6.4** — squint test at 25% beside a real screenshot
> - **L2 sweep re-reviewed in situ** for R3 (≥90% understandable) and R4 (≥75% would change a decision). *R4 failures are fixed by raising that axis's legibility floor, not by rewording*
> - `edgecase.md` §5 — **switching the anchor regenerates the sentence.** The stale-sentence bug is the most likely defect in this feature; assert it explicitly
> - Error injection: a forced throw renders a clean Myntra PDP with no feature

**Milestone:** tag `p3-demoable`. **From here the artefact can be shown to anyone.**

**Risk:** medium. **Cut option:** none.

---

## 7. P4 — The spine

**Goal:** the narrative path end to end, and the loop closing.

**Work**
- Two-row sticky top bar: address pill · MynCash pill · search with rotating placeholder, mic, camera · bell · wishlist · profile (`reference-capture.md` §12)
- **Four-tab** bottom bar — `Home · fwd · LUXE · Bag`. `fwd` and `LUXE` render but are **provably non-tappable** (`architectureplan.md` §5)
- Home feed — the modules that carry the app's character, not all twenty (`reference-capture.md` §13): category circles · banner carousel · Continue Browsing These Brands · Myntra Recommends with the `Buy It Again` chip · Shop By Category · quick-action tiles · sticky filter bar · infinite grid
- **Product cards, both variants** — overlay and grid, with rating pill, `Add`/`Added`, status ribbons, price block, orange discount (`reference-capture.md` §14)
- Bag → address → payment → order confirmation
- **The loop:** purchase appends an order → the wardrobe selector picks it up → it becomes an anchor elsewhere

> ### ✅ Eval E4 — the path holds
> - **`evals.md` §7.1** — route coverage crawl. Every tappable element resolves; no 404, no blank render, no console error. `fwd` and `LUXE` provably inert
> - **`evals.md` §7.3** — cold open: fresh browser, airplane mode after load, full path home → PDP → verdict → sheet → switch anchor → add to bag → checkout → order
> - **Loop test:** buy the denim, open a different jeans PDP, assert the newly bought item is offered in the switcher (`edgecase.md` §8.3)
> - Discount renders **orange** on the grid

**Risk:** medium — the home feed is where scope creeps. **Cut option:** drop feed modules to six. Never cut the grid or the checkout path.

---

## 8. P5 — Breadth

**Goal:** everything else an executive might tap.

**Work**
- **Wishlist** — header with count · Collections / Out of Stock · category circles · 2-col grid · card with rating pill, `Add`, price with **green** discount, `Delivery on …`, three-icon action row · OOS greyscale with `Similar` and red trash
- **Tier 1 wishlist variant** — one line, no chart, no switcher, between price and delivery (`architectureplan.md` §8.3). Suppressed when out of stock; **never invites from a list**
- **Orders** — status headers in Myntra's own vocabulary (`Delivered`, `Delivered (Replacement)`, `Cancelled`, `Refund Credited`), item cards, return-window line, review strip, and **"Who is this purchased for?"** with the profile pills
- **Profile** — the card stack, My Orders / Wishlist / Cashback, down to `APP VERSION`
- **Category listing** and **Search** over the mock catalogue

> ### ✅ Eval E5 — breadth and per-screen fidelity
> - **`evals.md` §6.2** — per-screen checklist complete for **all eleven screens**
>   *(twelve since 28 Aug — `Review Order` joined them, plus the size sheet, which
>   is a sheet rather than a route but has a §26 capture to be checked against)*
> - Route coverage crawl re-run and green
> - `edgecase.md` §8.2 — wishlist suppression cases: out of stock suppresses; no verdict suppresses silently; no invite ever appears in a list
> - Discount renders **green** in wishlist and **orange** on grids — the surface-dependent inconsistency reproduced deliberately
> - Orders shows the returned item, and the engine does not offer it as an anchor

**Risk:** low-medium. **Cut option:** search first, then category listing — the home grid already covers browsing.

---

## 9. P6 — Hardening

**Goal:** survive an unrehearsed tap by someone who did not read any of this.

**Work** — every item in `edgecase.md` §9, and the six ranked in §11:

1. Profile attribution — assert no cross-profile anchor is reachable
2. Stale sentence after anchor switch
3. Non-apparel invisible to the engine
4. No visible error state anywhere
5. Colour swatch never alone — tone words always
6. No `Date.now()` in seeded dates

Plus: missing-image placeholder in Myntra grey · order referencing a missing product · refresh resets to baseline · rapid back-navigation · iOS text scaling · SE-class layout · **safe-area insets** (`viewport-fit=cover` plus `env(safe-area-inset-*)`, so the bottom bar clears the home indicator on a notched iPhone).

**Landscape was brought forward and is already done** — fixed on 27 Aug during P1, because the width-only frame rule mistook a sideways phone for a desktop. See `edgecase.md` §9.

> ### ✅ Eval E6 — demo integrity, all pass/fail
> - **`evals.md` §7.2** — error injection renders absence, never a broken card
> - **`evals.md` §7.4** — device matrix: SE (Tier 1 at two lines must not push the CTA below the fold), Pro, desktop ≥640px, landscape, text scaled up
> - **`evals.md` §7.5** — projector check and colour-blind simulation. **Tone words must carry the meaning without the swatch**
> - All six `edgecase.md` §11 DEMO-CRITICAL items individually verified and signed off
> - Full route crawl, third run

**Risk:** low, but this is the phase most likely to be squeezed — and it is the one protecting the room. **Cut option:** none of the six. Device matrix may narrow to SE + Pro + desktop.

---

## 10. P7 — Rehearsal and release

**Goal:** a known-good, tagged, rehearsed artefact and a URL that goes in the deck once.

**Work**
- Remove `/_specimen`; confirm `?debug=1` is unreachable by tapping. **Done** — E0's two runtime checks moved onto `/`, which is the stronger claim, and the check that nothing links to the specimen became a check that nothing links into the overlay
- Confirm `robots.txt` and `noindex`; decide on Vercel Deployment Protection
- Run the scripted walkthrough on the actual presentation hardware, twice
- Lock the production URL into the deck
- Tag `v1.0-demo`

> ### ✅ Eval E7 — the release gate
> Every item under **"Before the artefact is shown to anyone"** in `evals.md` §9:
> - L2 sweep fully reviewed — R1 and R2 at 100%, R3 ≥ 90%, R4 ≥ 75%
> - L3 checklist complete for all **twelve** screens — `Review Order` joined
>   them on 28 Aug — and for the size sheet
> - All six DEMO-CRITICAL items verified
> - **One rehearsed end-to-end run on the presentation hardware**
> - Tagged release exists
> - Plus: the artefact opens cold on a phone that has never seen it, on mobile data

---

## 11. The descope ladder

If the schedule slips, cut **in this order** and stop as soon as you are back on track. Decide by the end of 31 August, not on 3 September.

| # | Cut | Cost |
|---|---|---|
| 1 | Search | Low — an executive might reach for it, but the grid covers browsing |
| 2 | Category listing | Low — home already terminates in a grid |
| 3 | Payment screen — bag straight to confirmation | Low — nothing about the feature lives there |
| 4 | Home feed modules, twenty down to six | Low — character is carried by the first screenful |
| 5 | Colour-critical product | Medium — loses one of the three L1 sub-doubts |
| 6 | Wishlist comparison line | Medium — loses the tie to the assignment's own metric |

**Never cut:** the PDP · Tier 1 · Tier 2 · the abstention product · Orders and the wardrobe · the loop · any of the six DEMO-CRITICAL items.

The last row is the point. Everything protecting the room stays, whatever else goes.

---

## 12. Decisions still open, and when each is forced

| Open item | Source | Forced by |
|---|---|---|
| `MEMORY_HORIZON_MONTHS` — proposed 18 | `edgecase.md` §13 | **P1** — the seed data has to sit either side of it |
| Legibility floors and sanity ceilings | `evals.md` §5.3 | **P2**, tuned during the sweep |
| Axis salience weights per garment type | `architectureplan.md` §20 | **P2** |
| `INVITE_NO_TYPE` on first view or on return | `edgecase.md` §13 | **P3** |
| ~~Listing filters functional or visual-only~~ | `architectureplan.md` §20 | **Settled at P5** — sort is functional, filter chips are marks. Sorting fifteen garments is honest; filtering them empties the grid on the second tap, and an empty listing reads as a broken app |
| ~~QR beside the desktop frame~~ | `architectureplan.md` §12 | **Settled at P7** — built, closed by default, sized for one person at a monitor rather than for a room |
| Segment name — "Unresolved Intenders" | `problemstatement.md` §19 | The deck, not the build |

---

## 13. What this plan assumes

Stated so a wrong assumption is caught now rather than on 2 September.

- Myntra's image CDN stays reachable long enough to pull the catalogue images in P1. **Pull them all in P1**, not lazily
- The 20 reference screenshots remain available locally — they are gitignored and exist only on the build machine
- No further reference capture is needed. `reference-capture.md` §25 says nothing is blocking; if a screen turns out ambiguous during P3–P5, capture it immediately rather than guessing
- The deck is built in parallel by someone, or in the two days this plan protects. **The build finishing on 2 September is what makes that possible**
