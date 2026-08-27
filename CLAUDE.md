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
| P3 PDP + Tier 1 + Tier 2 | done, tagged `p3-demoable`, deployed. Eval E3's automated half green — 120 unit, 56 browser, run against production. Its human half (sweep R3/R4 in situ, §6.2 line-by-line, §6.4 squint) is graded once, provisionally |
| P4 spine | done, tagged `p4-spine`, deployed. Eval E4 green — 12 browser checks: route crawl, `fwd`/`LUXE` inert, the cold open end to end, the loop closing |
| P5 breadth | not started — next up |
| P6–P7 | not started |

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
holding every tunable. The PDP at `/p/[productId]` is the real screen as of P3.

**The engine runs in the browser on the PDP.** `evaluate()` is called inside
`components/feature/FeelsLike.tsx`, on the server for the first paint and in the
client on every switch, because the anchor switcher has to regenerate the
sentence *with the sheet still open* — a round trip would either close the sheet
or leave the old words up while the new ones arrive. Purity is what makes that
free. There is exactly one copy of the verdict in the tree, so the stale-sentence
bug is unrepresentable rather than merely tested for.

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
  selector rather than filtered from it. **Confirmed by Arvind 28 Aug**, and
  `evals.md` A6 corrected to match — it was the last document still disagreeing.
- **`evals.md` §4.3's ban on the bare word "you" cannot be read literally** — the
  document's own model sentences are *"the Levi's 501 you bought in March"*. What
  is banned is the body, so `lib/content-rules.ts` checks the phrases (`your
  size`, `fits you`, `your shape`) and the "name the anchor" rule stands.

### From P3

- **Tier 1 renders *below* the size chips — settled 27 Aug.** Three documents
  disagreed and it took reading all of them to see it. `context.md` §2.1, the
  decisions register, says *"Sits under the size chips"*. `architectureplan.md`
  §8.1 and `evals.md` §6.3 both say *between `Select Size` and the chips*.
  `reference-capture.md` §22 settles it in favour of the first: Myntra puts its
  **invitation** above the chips (State A) and its **verdict** below them
  (State B, `We Suggest Size XS`), and what we render is a verdict. So the two
  later documents drifted from §2.1 and the build now matches §2.1 and the
  capture. **If either of those two is ever edited, edit them to say "below".**
  The one place ours still departs from the capture: the lower card renders with
  or without a size selected, because fabric does not vary by size (§8.1) — in
  the real app that slot is empty until a chip is chosen.
- **Tier 1 shows the two-line form, not the engine's full sentence**
  (`edgecase.md` §6.4, `headline()` in `lib/tier2.ts`). The rule is *"wraps to a
  maximum of two lines, then truncates the anchor phrase, never the verdict"*,
  and the full sentence broke it on every garment — three lines at 390px, four
  at 375. So the anchor collapses to its possessive short form (*"your Levis 511
  jeans"*, which is how §8.1 draws this line and how `problemstatement.md`
  writes its headline example) and only the lead claim survives. **The verdict
  clause is never touched.** Applied unconditionally rather than on overflow:
  measurement showed keeping the second claim still overflows on three of four
  shapes, and a cascade that fires almost every time is a constant wearing a
  condition. The second claim is not lost — it opens Tier 2 and is a bar and an
  evidence row inside it. `evals/sweep.md` now prints both columns, `Tier 1` and
  `Tier 2`, because both are read by somebody. An E3 browser check asserts two
  lines at most on every garment.
- **Tier 1's grey sub-line carries the date, not the anchor's name.** Once the
  line above names the garment, restating it is noise; the date is the one thing
  the collapsed form drops, it is what makes the claim checkable against the
  order history, and on a repeat purchase (*"you've bought twice"*) it is the
  only place a date appears at all.
- **`MAX_ROWS = 3`, and colour is one of the three.** `architectureplan.md`
  §8.2's worked example draws two bars and a colour row and calls it three, so
  when colour is live the fabric axes get two slots. The chart and the evidence
  list are generated from the same set and can never disagree about what was
  compared.
- **`BAR_FULL_SCALE = 4` in `lib/config.ts` is what makes "never normalised"
  checkable.** Four times an axis's legibility floor fills the half-track, on
  every garment, always. Both the unit eval and the browser eval compute the
  expected bar length from the delta alone and demand the rendered pixels match,
  so a chart that ever rescales itself to what is on screen fails.
- **The feature cannot take the route down.** Two guards, not one:
  `safeEvaluate()` try/catches the engine (which a React boundary would not save
  from a 500 on the server pass), and `FeatureBoundary` catches a component that
  throws while rendering. Both end in the same place — the widget is absent, the
  PDP is untouched. `?error=1` throws **after hydration** on purpose; throwing
  during render 500s the route, which is the opposite of what E3 asserts. The
  eval now checks the status code is 200.
- **The content rules run over Tier 2's prose too** (`checkProse` in
  `lib/content-rules.ts`), across every garment × every profile. It immediately
  caught *"in the last 18 months"* tripping the durability ban on `\blasts?\b`.
  The prose was reworded to *"in the past 18 months"* rather than the rule
  carved into — a rule that is bluntly right stays blunt.
- **Two switchers, one control.** Tier 2's top-right chip opens a menu with
  `Comparing with` (wardrobe garments) and `Shopping for` (profiles). `evals.md`
  §6.3 requires the anchor switcher to *be* Myntra's profile control; putting
  both lists in it also makes the DEMO-CRITICAL profile filter one tap away
  instead of a URL parameter.
- **Chrome the payload does not carry, derived rather than authored.** The bank
  offer on the MEGA DEAL card is 7.5% of the listed price rounded to ₹10, so the
  two numbers on that card can never contradict each other. The seller is the
  brand, uppercased. The ratings breakdown is a fixed Gaussian around the
  published average that sums to the published count — deterministic, and it
  averages back to the real rating.
- **`lib/listing.ts` strips the brand from the title.** Myntra's `name` repeats
  the brand (*"The Roadster Lifestyle Co. Men Slim Fit…"* against a brand of
  *"Roadster"*) and the captured PDP does not print it twice. Two rules: drop a
  literal brand prefix, else cut at the audience word.
- **Every widget in §21 is now built, including the two UGC modules.** Arvind
  called it on 27 Aug after I argued for cutting them. How they stand in:
  - **`Style this Look`** needed nothing invented. Each look pairs the viewed
    garment with a real item from our own fifteen, never of the same garment
    type, and the footer totals the two actual prices. The only stand-in is the
    hero shot: it is the viewed product's own primary image rather than a
    composite of both pieces, because we cannot photograph an outfit we do not
    own.
  - **`Styling Ideas from Studio`** is the one deliberate departure from the
    capture. The real module is creator UGC — the captured frame shows a named
    private individual with a follower count — and inventing plausible creators
    with plausible followings would be **fabricated social proof inside a pitch
    artefact**. So the posts are attributed to **Myntra Studio itself**, a
    first-party account rather than a person, and titled by the look. Layout,
    strip, avatar ring, `SHOP ALL` and the product row are all faithful; only the
    identity is institutional. Like counts derive from the product's rating
    count, so they are deterministic. **If this is ever revisited, the line worth
    holding is: no invented individuals.**
  - Ratings & Reviews still renders the score and the breakdown but **no review
    text and no customer photo strip**, for the same reason — those would be
    invented testimony.
- **The `Product Code` block is headed `More Information`**, not `Product
  Details`. The build had the latter, which duplicated the content-group heading
  two sections above; `reference-capture.md` §21 and IMG_0584 both say the
  former. Found while building the UGC modules.
- **`?debug=1` still escapes the device frame; the bottom sheet does not.** The
  sheet reproduces the frame's geometry from the same tokens instead of putting a
  transform on `.device-frame` — a transform there would trap the overlay inside
  the phone, which is the opposite of what §14 wants.
- **The tokens eval now discovers stylesheets rather than listing them**, and
  also checks `.tsx`. Two documented exemptions: `components/pdp/icons.tsx` (the
  Myntra wordmark is artwork, not a palette entry) and `debug-overlay.css`
  (deliberately off-palette). `themeColor` in `layout.tsx` is pinned to
  `--surface` by a test, because the metadata API cannot take a custom property.

- **Myntra's own size recommendation now renders above ours — added 27 Aug.**
  `reference-capture.md` §23 asks the artefact to demonstrate *"you already do
  this for size; we propose you do it for feel"* **side by side on one screen**,
  and it could not while Feels Like occupied the slot alone. Now two cards stack
  under the chips with identical anatomy: `We Suggest Size 32 · Why 32 for me?`
  then `20% lighter than your Levis 511 jeans · Why this feel?`.

  **The size is derived from the same wardrobe the fabric engine reads**
  (`lib/size.ts`) — Arvind bought the Levi's 511 in 32, twice, so both cards are
  fed by one order. That is the half worth more than the pixels: same
  infrastructure, different attribute, demonstrable rather than asserted.

  It needs **no tagged purchases**. `Docs/ss/123.png` shows Myntra recommending a
  size on a thin account behind a **short-form sheet** — one generic line, *"We
  consider fabric, fit, and your past purchases and suggest the best fit to
  you."*, no evidence rows, no `Generated By AI`. That is what is built, verbatim.
  The long form (IMG_0587) is the variant we do **not** copy: its evidence rows
  and provenance label belong to the card underneath, which is the one making a
  claim it has to substantiate.

  Fallback when the wardrobe holds nothing of that type: the **median available**
  size, never the first — a card that always says the smallest size in the list
  reads as a bug the moment anyone notices.
- **The Colour row compares shades — settled 27 Aug.** It used to read *"White
  against navy blue — from the listing's own swatch"*, which names what the
  photograph already showed. Arvind's ask, in his words: *show the user who is
  unsure what shade a colour is how it compares to a similar colour they already
  own.* It now reads **"Two shades deeper than your Levis 511 jeans."**

  How: the five pairs of jeans shared one identical blue. They now sit on a
  three-rung wash ladder ~11 ΔE apart, and `SHADE_STEP_DELTA_E` in `lib/config.ts`
  turns the ΔE into a countable number of shades. The shade words come from
  Myntra's own copy — "Dark shade", "Medium shade", "heavy fade" — but **the rung
  each garment sits on is chosen for the demo**, which is allowed: this is mock
  data and the catalogue has to contain the case worth showing. The Roadster sits
  two rungs from the Levi's the shopper owns; the HRX skinny sits on the same
  rung, so a genuinely identical wash still reads *"Almost exactly like…"* rather
  than inventing a difference.

  **Different colours are left alone.** Green against navy still reads "Green
  against navy blue" — Arvind's ask was about shades, and he said so explicitly.
  There is no honest shade sentence between a green and a navy anyway.

  Cost: no network, no new SKUs. An earlier plan to fetch four unfetched HRX
  colourways was the wrong answer to this and was dropped.
- **One profile, two controls.** Both sheets carry a profile switcher, so the
  profile lives in `Pdp.tsx` and both cards are controlled by it. Two copies of
  "who is this for" on one screen is exactly the cross-profile bug
  `edgecase.md` §4.2 calls DEMO-CRITICAL; an E3 check switches profile inside
  *their* sheet and asserts *ours* re-answers. `FeelsLike` also stores the anchor
  pick together with the profile it was made under, so an order id can never
  survive into another person's wardrobe.
- **The stylesheets are a three-way split, and the split is the argument.**
  `pdp.css` is Myntra's product page · `components/pdp/sheet.css` is Myntra's
  bottom-sheet pattern, shared by both cards · `components/feature/feels-like.css`
  is the proposal and nothing else. The sheet chrome moved out of the feature's
  file when the size card started using it — the scrim, the opening pill, the
  switcher, the helpfulness question and the pink dismiss are all theirs. What is
  left in `feels-like.css` is Tier 1's card, the diverging bars, the swatch pair,
  the evidence rows and the `Generated By AI` line.

### Settled by Arvind on 28 Aug

- **Percentages round downward, not to the nearest 5** (`formatPercent` in
  `lib/engine/language.ts`). Every printed figure is now a floor — *at least*
  this much lighter — so the feature can never be caught overstating a
  difference in its own favour on a seller's own listing. The cost is the other
  end: a genuine 24.9% understates as 20%. Two sentences in the whole sweep
  changed, both of them downward: the Roadster against the Flying Machine
  (a true 23.0%) went from *"25% lighter"* to *"20% lighter"*, and the Puma
  hoodie's second claim from *"25% thicker"* to *"20% thicker"*. **`evals.md`
  §9's R1–R4 grading is stale by two sentences and wants a re-read.**
- **A6 is `INVITE_NO_HISTORY`**, confirming what was already built. A wardrobe of
  only non-apparel has no history at all, because non-apparel is absent from the
  selector rather than filtered from it. `evals.md` §4.2's truth table has been
  corrected to match — it was the last document still saying `INVITE_NO_TYPE`.

### From P4

- **The session lives in memory, and that is the decision.** `lib/store/AppStore.tsx`
  holds the bag, the wishlist and the orders placed during the demo. Nothing is
  written to storage, so **a refresh resets to the seeded baseline** — the
  rehearsed path starts from the same world every time, a stray purchase from an
  earlier run cannot change a sentence in the room, and the server's first paint
  and the client's first render see identical state, so there is no hydration
  seam. `implementationplan.md` §9 asks for this at P6; it comes free here.
- **The loop closes by doing nothing special.** `FeelsLike` and `suggestSize`
  read `useOrders()` rather than importing `ORDERS`, and the wardrobe is a
  selector over that list. Buying a garment appends an order and it is an anchor
  on the next PDP — no cache to invalidate, no code path that knows a purchase
  happened. Demonstrated in the browser on 28 Aug: buy the Roadster, open the
  HRX skinny, and the switcher offers *"Roadster jeans · August"*, giving
  *"20% heavier than the Roadster jeans you bought in August, with half the
  stretch."*
- **A placed order lands `delivered`, not `in-transit`.** Realism says
  in-transit, and `data/types.ts` is explicit that you cannot anchor on a
  garment you have not held. But `edgecase.md` §8.3 requires the bought item to
  be an anchor *immediately*, and a demo that says "come back in three days"
  demonstrates nothing. **The checkout is the only place in the artefact that
  compresses time.**
- **A purchase carries the profile it was made under.** The bag line records the
  PDP's active profile and the order takes it as `purchasedFor`. Without it,
  buying a kurta while shopping for Amma would put it in Arvind's wardrobe —
  the DEMO-CRITICAL bug of `edgecase.md` §4.2, reintroduced through the checkout
  rather than through the engine. The confirmation screen names it out loud.
- **`fwd` and `LUXE` are provably non-tappable**, three ways: `<span>` with no
  href, no handler, and `pointer-events: none`. E4 asserts all three, because
  markup alone is not proof and an inert-but-clickable tab is the executive's
  first tap.
- **Everything whose screen is P5 renders as a mark, not a control** — the
  category circles, Shop By Category, the quick-action tiles, the filter bar,
  `ALL · MEN · WOMEN · KIDS`, and the top bar's search, bell, wishlist and
  avatar. `architectureplan.md` §5: *there is no such thing as an
  inert-but-clickable control in this build.* This also fixed two live buttons
  on the PDP that did nothing — its bag icon now links to `/bag` with a live
  count, its heart became a mark. **P5 turns these back into controls as it
  builds their screens.**
- **Non-apparel is not shoppable — decided 28 Aug.** `SHOPPABLE` in
  `data/products.ts` is the browsable catalogue, and `/p/trimmer-philips`
  returns 404. The trimmer stays in the order history, where it earns its place:
  coverage rows `non-apparel` and `non-apparel-invisible` still pass, and A6
  still holds. What it lost is a product page — Arvind called it, and he was
  right: the PDP rendered *`Select Size · Onesize`* with **"We Suggest Size
  Onesize"** above it, which is a screen that makes the room ask the wrong
  question about an argument concerning cloth. It also surfaced in `Buy It
  Again`, because that reads the history; you cannot buy again what has no page.
  The rule is one line rather than a special case for one SKU: **the storefront
  sells apparel, and the history remembers everything.** Four components were
  each writing that condition out and now share it. E2 iterates `SHOPPABLE`; E4
  asserts nothing links to the trimmer and that its route 404s.
- **One invented micro-state: `Please select a size`.** Myntra opens a size sheet
  when you tap Add to Bag with no chip selected. Inventing that sheet would be
  inventing a screen, so the smallest honest stand-in is a line pointing at the
  chips already on screen. Nothing else on the spine is invented UI.
- **Banners are catalogue photography under a typographic overlay.** We hold
  Myntra's product photography and none of its marketing creative, and the
  numbers on a banner are the catalogue's own, so a banner cannot contradict the
  card it links to.
- **The category circles are line glyphs, not photographs.** A circle labelled
  `Footwear` showing a pair of jeans is a worse lie than a glyph is a
  simplification, and we own no footwear. Drawn in the same family as every
  other icon.
- **The infinite grid rotates rather than repeats.** Page *n* starts the
  catalogue at offset *n*, so the second screenful is not the first again —
  the tell that gives a mock away on the one screen people scroll without
  thinking. Capped at four pages: fifteen products cannot be endless honestly.
- **The COD line lost its `₹10 additional fee`.** It is real Myntra copy and it
  stays on the PDP, but naming a fee an inch above a total that does not include
  it is two numbers on one screen that do not add up — the commonest tell in a
  mock.
- Two layout rules worth not relearning: `.device-viewport` is a flex column
  with a `100dvh` floor, because under 640px the frame's height is a
  `min-height` and a percentage height on the page resolves against nothing —
  which floated the bottom bar halfway up a short screen. And the bag carries
  both a sticky CTA and a sticky tab bar, so `.flow-tabbed` lifts the CTA clear
  of the bar instead of leaving `PLACE ORDER` behind it.

## Open, unresolved

- **The bare word "you" is implemented as permitted, and unconfirmed.**
  `evals.md` §4.3 bans second person, but its own model sentences read *"the
  Levi's 501 you bought in March"*. `lib/content-rules.ts` therefore bans the
  body phrases (`your size`, `fits you`, `your shape`) and lets the feature name
  the garment its owner bought. Read literally the ban would require rewriting
  every sentence without naming the owner, which removes the thing that makes
  them land. **Arvind deferred this on 28 Aug — revisit before the deck.**
- **The L2 sweep is reviewed and passes — provisionally, 27 Aug.** Arvind was
  explicit that this is **not a final sign-off**: R1–R4 get re-run once the MVP
  is whole and again after friends have looked at it, because seeing the
  sentences in a finished app — and hearing someone else react to them — is a
  different test from grading them in a list. Treat the numbers below as the
  current reading, not as a closed gate. Graded from
  `evals/review-sheet.md` (`npm run review-sheet`), which deduplicates the 47
  sweep rows to the 22 distinct sentences and prints each one's axis values
  beside it so R1 is answerable without opening `data/fabric.ts`.

  | | Result | Bar |
  |---|---|---|
  | R1 true | 22/22 · 100% | 100% |
  | R2 clean | automated, green | 100% |
  | R3 understandable | 22/22 · 100% | ≥ 90% |
  | R4 would change a decision | 21/22 · 95% | ≥ 75% |

  The single R4 failure is **item 9**, the cross-family colour sentence — see
  the open item below. `evals.md` §9's "L2 sweep fully reviewed" gate is met on
  this reading. Re-run `npm run review-sheet` and re-grade after any threshold or
  wording change, at the end of the MVP, and after the first outside opinion.
- **The delivery address is deliberately incomplete.** `SHIPPING_ADDRESS` in
  `data/user.ts` carries only what the repo already had — a name and
  *"3/736 Kala Kuan,…"* — so the checkout's address card shows no pincode and no
  phone. The reference screenshots hold the real ones and never leave this
  machine; completing a real address with invented digits reads worse than
  showing less of it. **If Arvind wants the full card, he supplies the missing
  lines.** Raised 28 Aug.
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
