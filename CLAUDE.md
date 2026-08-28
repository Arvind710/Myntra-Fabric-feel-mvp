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
4. `Docs/walkthrough.md` — the scripted demo run, written at P7. Read it before
   changing anything on the path it walks.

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
| P5 breadth | done, tagged `p5-breadth`, deployed. Eval E5 green — 25 browser checks across wishlist, orders, profile, listing and search, plus 4 unit checks on the wishlist sentence. All eleven routes in `architectureplan.md` §5 now exist |
| P6 hardening | done, tagged `p6-hardened`, deployed. Eval E6 green — 14 browser checks (the six DEMO-CRITICAL items one block each, the device matrix, the third route crawl) plus 5 static checks on the safe area, the image fallback and the clock ban |
| Post-P6 fixes | eval **E8** green — 17 browser checks on the size sheet and Buy Now (`evals.md` §9a). Plus the persona, `?q=` on search, and the feed ranked by what the feature can say |
| P7 | **build half done, deployed.** `/_specimen` deleted, the QR built, three decisions settled, `Docs/walkthrough.md` written. 135 unit + 133 browser green locally; against production 132/133, the one failure a cold-deploy image timeout that passes in 2.6s warm. Eval E7 is the release gate and **five of its items are human and still open** — see *What E7 still wants* |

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
`EVAL_BASE_URL=https://myntra-fabric-mvp.vercel.app npx playwright test --workers=1`

**`--workers=1` when the target is production**, not the local default of two.
Two workers over the network make Vercel time out a resource on some test —
a different one each run, always `net::ERR_TIMED_OUT`, always green in
isolation. It is the same contention the config comment describes, over a
slower link. The local `npm test` is the gate; this is the spot check.

**One worker is not enough on the first run after a deploy.** Seen at P7:
`--workers=1` against a build pushed thirty seconds earlier still failed one
garment with the same `net::ERR_TIMED_OUT`, fifteen of them, the test taking
37.3s. Re-run alone it passed in **2.6s**. A fresh deploy invalidates the
optimiser's cache, so the first pass over the suite is asking Vercel to resize
several hundred images it has never resized. Nothing is wrong when this
happens — **warm the URL first, or re-run the one test.** It is the same fact
the walkthrough opens with, arriving from the other direction.

**That is about the test runner, not about the site**, and the difference is
worth stating because the sentence reads the other way round. Two Playwright
workers are two headless browsers doing 129 tests back to back with no pauses,
hitting **hundreds of distinct image URLs cold** — every surface asks the
optimiser for a different width. Measured against production on 28 Aug:

| | |
|---|---|
| An optimised image, first request | ~0.45s, `x-vercel-cache: MISS` |
| The same image after that | **~0.15s, `HIT`** |
| Home HTML | 0.17–0.42s |
| **Two people browsing five screens each, at once** | zero errors |
| **Eight people, four image-heavy screens each, no pauses** | ~3s per screen, **zero errors** |

So a room opening the link together is fine, and `edgecase.md` §9's *"two people
open the link at once → independent sessions"* holds. **The one practical
consequence for P7: open the URL once before the meeting.** The first visitor
per image size pays for the optimisation; everyone after them gets a CDN hit.


## What E7 still wants

The release gate is `evals.md` §9. Everything machine-checkable is green; what
is left is human, and none of it can be done from this machine. Written out
because the list is longer than it looks and two of these had never been
recorded anywhere.

| Gate item | State |
|---|---|
| L1 automated, L4 route coverage, cold-open path | green, every push |
| **L2 sweep re-graded — R1/R2 100%, R3 ≥ 90%, R4 ≥ 75%** | **open.** The 27 Aug reading was explicitly provisional. `npm run review-sheet` is current; only the persona rename moved, so R1–R4 stand — but items 1, 2 and 10 predate the floor-rounding change and want a re-read in the finished app |
| **L3 per-screen fidelity, twelve screens + the size sheet** | **open, and never recorded at all.** `evals.md` §6.2. The PDP got its line-by-line at P3, provisionally; the other eleven screens and the size sheet never have. Largest unticked item on the gate |
| **§7.5 projector + colour-blind pass** | **open, never run.** Specified since P6. The guarantee underneath is unit-tested — a colour swatch can never render without its tone words (`tier2.test.ts`, `data.test.ts`) — so the risk is low, but the check has not happened |
| Six DEMO-CRITICAL items verified | green — E6 covers each in its own block |
| **One rehearsed run on the presentation hardware** | **open.** `Docs/walkthrough.md` is the script |
| **Opens cold on a phone that has never seen it, on mobile data** | **open** |
| **A tagged release** | **open** — `v1.0-demo`, and it should come *last*, once the four above pass, so the tag marks a commit that is actually known-good |

**Three things could be moved on without Arvind**, offered 28 Aug, repeated 29
Aug, and not yet taken up: filling in the L3 checklist so only the squint judgement is left;
running the projector and colour-blind pass programmatically (contrast ratios
over every rendered pair, deuteranopia and protanopia simulation on the screens
carrying swatches); and building the reach sensitivity table below.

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
  Myntra publishes no composition string at all for it — `Material & Care` reads
  `Cotton` and `Machine Wash`, where the Roadster's reads `79% Cotton, 19% Poly,
  2% Spandex` — so the feature staying silent is grounded in genuinely missing
  data rather than staged. Do not swap in a different jeans SKU without checking
  the replacement also lacks a composition.

  **The mechanism, so it never has to be re-derived** (asked again 28 Aug): a
  fibre split supports confident guesses about weight, stretch and thickness;
  the bare word *Cotton* supports one — that it is not see-through. So the
  Wrangler's axes come out `opacity medium` and `weight · thickness · stretch ·
  surface` all `low`, against the Roadster's four at high or medium.
  `lib/engine/eligibility.ts:46` is the whole rule — `usableAxes(product).length
  >= 2` — and one is not two. The state is `SILENT`, and `SILENT` renders
  **nothing at all**: no card, no placeholder, no reserved gap. `?debug=1` on
  that PDP prints the axis table and `usable axes 1`.

  It is the answer to the question the room will ask — *what happens when you
  are not sure?* — and being able to show the feature declining, on a garment
  where the reason is Myntra's own missing data, is worth more than any sentence
  that does render.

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

### From P5

- **The wishlist is seeded, and the five garments are the fixture.**
  `data/wishlist.ts` — an empty wishlist demonstrates nothing and the Tier-1
  wishlist variant has nothing to render beside. Three of the five cards carry
  **no** comparison line, which is the point of the fixture: out of stock
  suppresses, no verdict suppresses silently, and an invitation never appears
  in a list (`edgecase.md` §8.2). Nothing marks the absence — no empty band,
  no placeholder, no reserved height.
- **The wishlist line is a third sentence shape, not a smaller Tier 1.**
  `wishlistLine()` in `lib/tier2.ts`. The card is half a phone wide, where
  Tier 1's collapsed form already runs to three lines, so the anchor is named by
  **brand alone** — *"20% lighter than your Levis."* The verdict clause is still
  never touched, which is §6.4's inviolable half. It returns `null` for every
  non-verdict state, so the suppression rule lives in the sentence layer where
  the eval can reach it rather than in the component.
- **One product is out of stock on purpose, and it is the Flying Machine.**
  `outOfStock` in `data/products.ts`; every surface derives the state from the
  sizes array via `isOutOfStock()` rather than from a second flag, so a card, a
  grid and a PDP cannot disagree. Three consequences: no `Add` on the grid card,
  the out-of-stock card in the wishlist, and on its PDP **struck chips, no size
  recommendation, and an `OUT OF STOCK` mark in place of the CTA pair.** The
  express delivery row goes too — *"Get it by Tomorrow"* an inch above
  `OUT OF STOCK` is the same contradiction the COD fee line was removed for.
  It pairs with the 26-month-old order on purpose: jeans bought two years ago
  being no longer stocked is the most ordinary story in the catalogue.
- **Sort is functional; the filter chips are marks — settled 28 Aug.** That
  closes the open item `implementationplan.md` §12 parked at P5 and
  `architectureplan.md` §20 carried from the start. Sorting fifteen garments is
  honest — every ordering is a real ordering of the whole catalogue, and
  `Price: Low to High` is the one control anyone reaches for. Filtering fifteen
  is not: a size or brand filter empties the grid on the second tap, and an
  empty listing in the room reads as a broken app rather than as a small
  catalogue. The sort sheet reuses `sheet.css` — Myntra's own bottom sheet, the
  third widget to open one.
- **P5 turned four marks back into controls, and left two as marks.** The rule
  is unchanged (`architectureplan.md` §5); what changed is which screens exist.
  Now controls: the top bar's **search**, **wishlist** and **profile**, home's
  **Shop By Category**, and the PDP's heart (which is now the wishlist's heart,
  not a local boolean). Still marks: the **bell** (no notification centre) and
  home's **category circles** — those read `Fashion · Beauty · Footwear`,
  storefronts that no listing over fifteen garments could honestly stand behind.
  The wishlist's circles *are* filters, because there they are garment
  categories and the capture shows them filtering. **Two live-but-dead PDP
  buttons were also found and fixed** — the 360° spin and Share are marks now;
  E4 had not caught them because its crawl only follows links.
- **The return-window line appears only once the window has actually shut.**
  A garment bought during the demo is delivered the same instant, so the
  captured line would read *"window closed on 10 Sep 2026"* — a future date in
  the past tense. Myntra prints an open window too, but no capture holds that
  wording, and this project does not invent copy, so the line is simply absent
  until it is true (`isReturnWindowClosed` in `lib/dates.ts`).
- **`Who is this purchased for?` renders, and does not re-attribute.** It is
  §18's finding and the visible proof that the DEMO-CRITICAL attribution filter
  reads a field Myntra already populates. It is a mark: re-attributing a
  delivered order rewrites the wardrobe two screens away with no undo, and
  `Add Profile` is a screen this artefact does not build.
- **Three small shared modules came out of this phase**, each because a second
  or third caller appeared: `lib/categories.ts` (label + drawn glyph per
  category — three screens print them), `lib/dates.ts` (formatting a stored ISO,
  never asking what time it is — the `Date.now()` ban is about the clock, not
  about `Intl`), and `components/feature/safeEvaluate.ts` (the engine guard, now
  that the wishlist card runs the engine too).
- **The tab bar needed pinning on short screens.** `position: sticky` only
  sticks while there is something to scroll, so a filtered wishlist or a search
  screen with no query left it floating halfway up. One rule in `shell.css`
  scoped to the three new roots; home and the checkout never hit it.
- **`Add` and *move to bag* are two different actions on a wishlist card.**
  `Add` puts the garment in the bag and leaves it on the list, exactly as the
  grid card's `Add` does; the bag icon in the three-icon action row puts it in
  the bag and takes it off. Doing both from one control made the `Added` state
  unreachable, which is a small thing and the kind of small thing a shopper
  notices immediately.
- **The route crawls wait for `domcontentloaded`, not `load`.** With eleven
  screens plus a page per garment, waiting for every optimised image took the
  crawl past its timeout; it asserts routing, not photography. Both crawls are
  also `test.slow()`. Two other settings changed in `playwright.config.ts` and
  the reason is worth keeping, because the symptom was misleading: **a different
  test failed on every run and none failed on its own** — E4's rotating
  placeholder, then E0's font check, then E3's chart, then E2's overlay. That
  reads as flakiness and is not. `next start` optimises images on demand, the
  home feed alone asks it for sixty cards, and P5 roughly tripled the suite's
  image traffic (a wishlist grid, an order list with a carousel and thumbnails,
  a listing grid per category, a search grid). Four Playwright workers doing
  that at once queued the resize jobs deep enough that a `page.goto` waiting on
  `load` outran first the 30s default and then a raised 60s. **The fix is
  `workers: 2`, not the timeout** — measured warm, a single optimised image
  comes back in ~0.2s and the home HTML in 0.04s. The suite was not slow; it was
  contending with itself. The 60s timeout stays as headroom.

### From P6

- **The two-line cap broke at 375px, and the fix is a wrap rather than a
  rewrite.** E3 asserts `edgecase.md` §6.4's cap at 390px, the width the demo
  runs at. E6 asked the same question on an SE and the answer was three lines
  for the colour-only sentence — *"Same cloth as your HRX tee, in green rather
  than navy blue."* — and, at 360px, for the invitation too. Nothing about the
  words could give: `headline()` has already spent its collapse, and the verdict
  clause is the half §6.4 says may never be touched. So **below 390px the
  sentence takes the whole row and the control drops beneath it**
  (`feels-like.css`, one media query). The breakpoint is a query rather than a
  flex basis because 390 is a real device width *and* the desktop frame's width,
  and a basis put the wrap point within two pixels of both. The E6 check runs
  over **every garment** at 375, not the longest sentence: character count
  turned out to be the wrong proxy — the invitation broke before four longer
  verdicts did.
- **`viewport-fit: cover` was missing, so every `env(safe-area-inset-*)` in the
  project resolved to 0px.** Four rules already referenced the insets and none
  of them did anything. It is set now, the PDP's CTA pair and Tier 2's dismiss
  pad themselves like the tab bar and the checkout already did, and a **static
  eval discovers every bottom-sticky rule and demands the inset** — so the next
  sticky bar cannot forget it.
- **A missing photograph is Myntra's grey, in two halves.** `img { background:
  var(--grey-100) }` in `globals.css` paints the box; `ImageFallback` (a
  document-level `error` listener in the capture phase, mounted in the root
  layout) sets the element's CSS `content` to the same grey, which is what
  leaves Chrome's own broken-image mark with nothing to draw. **Neither half
  alone is enough**, and one of them was found by looking: the pseudo-element
  trick that used to work for this now paints *over* loaded images in Chrome —
  verified in the browser, not assumed.
- **The clock ban now covers `app/` and `components/`.** E1 banned `Date.now()`
  in `data/` and `lib/`, which is where the seeded history lives; a component
  reading the wall clock drifts the artefact just as surely and nothing was
  checking. Bare `new Date()` is banned with it; `new Date(iso)` and
  `Date.parse` stay, because formatting a stored date is not asking what time it
  is. E6 also proves the consequence in the browser: with the device clock moved
  to November 2027, the PDP and the order list render **byte-identically**.
- **Buying for another profile is now asserted end to end.** E4's rehearsed run
  buys as the account holder, which is the case that cannot fail. E6 buys the
  Roadster while shopping for Amma and then opens another pair of jeans as
  Arvind: the Roadster is not in the switcher. That is the DEMO-CRITICAL
  attribution bug reintroduced through the checkout rather than through the
  engine, and nothing was covering it.
- **`edgecase.md` §9's missing-product row was corrected, not implemented.** It
  said the order card renders; the build drops it, because every field on that
  card except the status comes from the product and what would render is a card
  with no photograph, no title and no price. Absence is the answer the artefact
  gives everywhere else it has nothing to say. `lib/engine/anchor.ts` carried
  the same stale sentence in a comment and now agrees.
- **E0's font check was flaky and is fixed.** The specimen writes the resolved
  stack into the DOM from an effect, and reading `innerText` the instant `goto`
  returned caught an empty span on roughly one run in three. It retries now.
  A flaky eval is worse than no eval — it teaches you to re-run the suite.
- **Rapid back-navigation is checked inside the app's own history.** Stepping
  back past the first entry lands on `about:blank` and coming forward is a
  document load, which resets the session to the baseline *by design* — so the
  eval walks the entries the app itself pushed. Three round trips, then the
  verdict is recomputed and the bag still holds what went into it.

### Three UX bugs Arvind found after P6, and what they were

Reported 28 Aug, on the deployed artefact. All three were controls that looked
live and were not — the class `architectureplan.md` §5 exists to prevent, and
none of them were reachable by the evals as they stood.

- **`Add to Bag` and `Buy Now` read as dead on a PDP.** Both were working
  perfectly: they set `Please select a size` and stopped, exactly as designed.
  **The message rendered off-screen.** The CTA pair is `position: sticky`, so it
  is on screen from the first pixel of the page, while the size block is a
  thousand pixels below it — so a shopper who taps `Add to Bag` on the
  photograph gets feedback they cannot see, and the button reads as broken. Two
  changes: the line moved **under the chips**, where it points at the control it
  is asking for, and the tap now **scrolls the chips into view**. That is the
  honest equivalent of Myntra opening a size sheet, which we do not build
  because it would be inventing a screen. The scroll is instant rather than
  smooth on purpose — a smooth scroll is silently dropped in a background tab,
  which is the same class of bug again. **The old eval asserted the message
  existed; the new one asserts it and the chips are both in the viewport.**
- **The PDP's back arrow went home, not back.** It was the one back control in
  the app that was a `Link` to `/` rather than `router.back()` — so a garment
  opened from the wishlist, a listing or a search threw the shopper out to the
  home feed. Now `lib/useBack.ts`, shared by all seven screens that carry an
  arrow.
- **`useBack` also fixes the cold open**, which none of the six other screens
  handled: a route pasted straight into an address bar has nothing of ours
  behind it, and `history.back()` there either does nothing or leaves the
  artefact. **`window.history.length` cannot tell that apart** — a new-tab page
  counts as an entry, which I verified by trying it and watching the arrow exit
  to `chrome://newtab`. What can tell it apart is the app's own memory of the
  route this document opened at: if you are still on it, home is the only
  honest answer.

Four new E6 checks cover them, and one of those checks had to be gated on
hydration — the arrow is a client handler on server-rendered markup, so a click
that lands too early does nothing and fails for the wrong reason. Tapping a size
chip first is the cheapest honest proof the page is live.

### The captures that arrived on 28 August, and what they changed

Arvind supplied `Docs/ss/Buy-now flow/` (five frames) and
`Docs/ss/Add to bag size flow/` (three). They are recorded in
`reference-capture.md` §26–27, and they **overturned two standing decisions**.

- **The size sheet is no longer invented, so it is built.** P4's rule was that
  Myntra opens a sheet when you tap Add to Bag with no size, that inventing it
  would be inventing a screen, and that the honest stand-in was a line —
  *"Please select a size"*. That line is **retired**. `components/pdp/SizeSheet.tsx`
  is the captured sheet: one component, two callers, and the only difference is
  the pink CTA — `DONE` from Add to Bag, `Buy Now` from Buy Now, exactly as the
  two sets of frames show. **`DONE` adds to the bag** — one tap, confirmed by
  Arvind rather than guessed from a still.

  Three things in the frames are **not** built, and each is a data question
  rather than a layout one: the `Show sizing used by <brand>` checkbox needs a
  second size scale per brand, the `BODY: To Fit Waist 34.0in` line is size-chart
  data, and the per-chip prices vary by size in the capture and do not in this
  catalogue. The chips carry the garment's own price, which is true; the other
  two would be invented body and fit measurements on the one screen a
  fabric-feel pitch cannot afford to be caught inventing on.

- **Buy Now is single-item, and the bag is untouched.** The frame that settles
  it: the bag badge reads 6 throughout while `Review Order` shows one garment
  and a `Total MRP` equal to that garment's MRP alone. What was there before
  appended to the bag and jumped to the address step, so **tapping Buy Now on a
  ₹729 pair of jeans with a ₹479 tee already in the bag placed an order for
  both** — and no screen in between ever said so. Arvind found it; every eval in
  the project passed throughout, which is why E8 exists.

  `Review Order` (`/checkout/review`) is one screen, not a flow, and carries no
  Bag · Address · Payment stepper because it is not one of those steps. The
  store gained a `buyNow` line that `placeOrder` never sees and that never
  touches `setBag` — the absence is the feature.

- **The coupon is derived, like the MEGA DEAL bank offer.** The captured code is
  a personalised campaign off a real account, so what is reproduced is the
  shape: 10% capped at ₹150, rounded to ₹10, over a minimum the garment always
  clears. `Apply` really moves the total, and the header's *"You're saving"*,
  the price card and the button all move with it.

- **One delivery date on all three screens.** The PDP says *"Get it by
  Tomorrow"*, the sheet and `Review Order` print `Delivery by Fri, 28 Aug` — one
  number from the fixed epoch. The capture's `Delivery by 2 days` was dropped on
  purpose: it and *"tomorrow"* are two answers about one garment, which is the
  tell the COD fee line was removed for.

- **`Select` and `Confirm & Pay` both open the payment screen**, which is what
  the real app does. `/checkout/payment?buy=now` says which basket is being paid
  for; it is read on the server, because a Buy Now abandoned at `Review Order`
  leaves its line in place and a screen that guessed would eventually charge for
  the wrong thing.

`edgecase.md` §11a and `evals.md` §9a were written for these two features before
the code was, at Arvind's request, and E8 works through §11a row by row.

### Three other things settled the same day

- **The shopper is a persona now — Aryaan Rathore, NH 48, Sector 15 Part 2,
  Gurugram, Haryana 122001.** The artefact carried the real account behind the
  reference screenshots, and it is a public URL that goes in a deck. The profile
  id changed with the name, so `purchasedFor` reads `aryaan` throughout. **The
  address is complete now**, which closes the open item about the checkout's
  address card — it is a made-up resident of a real place, which is the right way
  round. Still no phone number: none was given, and a contact field is the one
  part of an address that could be dialled. The PDP was the only screen printing
  the address by hand; it reads `data/user.ts` like the other four.
- **Search keeps its term in the URL** (`?q=`), read on the **server**. Backing
  out of a result used to land on an empty field with the results gone. It is a
  server prop rather than `useSearchParams()` because the latter needs a Suspense
  boundary in a prerendered route, which makes the whole screen arrive blank —
  the E5 crawl caught it as *"/search rendered blank"*.
- **The home feed leads with garments the feature can speak about**
  (`lib/feed.ts`). The catalogue's own order put four already-owned garments
  among the first seven; somebody handed the artefact cold tapped three of them,
  read *"You already own this"* each time, and concluded the feature was broken.
  It was working. Verdicts now rank first, then invitations, then owned, then
  silent — **ranking, not hiding**: every garment is still in the feed, still in
  its listing, still findable, and the abstention product is still the abstention
  product. `Myntra Recommends` lands on `Styles You've Viewed` rather than
  `Buy It Again` for the same reason; the chip keeps its place, first in the row.

### What 28 August leaves for P7

Checked rather than assumed, because most of it looked like it would not
propagate and some of it does.

**Carries into the release gate**

- **`E8` joins `E7`.** `evals.md` §9a says so; the gate is no longer six evals.
- **Twelve screens, not eleven.** `/checkout/review` is new, so §6.2's per-screen
  L3 checklist and §9's gate both grew — plus the **size sheet**, which is not a
  route but is captured (§26) and sits on a purchase path. `evals.md` and
  `implementationplan.md` are corrected; `architectureplan.md` §36 and §608 still
  say eleven and are left alone, because they are period statements about why
  Next.js was chosen rather than anything that gates a release.
- **Two routes read the URL on the server now** — `/search?q=` and
  `/checkout/payment?buy=now` — so they render per request rather than at build
  time. §16's *"static prerender for all eleven routes"* is annotated.

**Changes the rehearsal, in two places**

- **`Add to Bag` with no size opens a sheet.** If the script taps the button
  before the chip, there is now one more tap — and it is a good one: the sheet is
  Myntra's own screen, and stopping on it for a beat shows the artefact matching
  the app in a place nobody expects a mock to bother with.
- **Home reorders after the rehearsed purchase.** Measured: the front rail opens
  `roadster · hrx-skinny · hrx-oversized · hrx-logo-green · puma · arrow-textured`,
  and after buying the Roadster it opens `hrx-skinny · …` — the bought garment
  drops out, because `lib/feed.ts` ranks `OWNED` below every verdict.
  **Settled by Arvind, 28 Aug: leave it as it is.** So it is a line in the
  walkthrough rather than a surprise — on the way back to home, *"notice it has
  stopped showing me the jeans I just bought"*, which is the feature's own
  argument happening on a screen that is not the feature. The alternative was
  freezing the rail's order at first render; it was declined, and freezing it
  would remove the moment along with the surprise.

**Does not carry**

- **The L2 sweep grading survives the rename.** Only the sweep's section heading
  changed — no sentence names the shopper, they name the garment. R1–R4 stand on
  their previous provisional reading, still stale by the two percentage sentences
  and no more.
- Coverage, the truth table, the anchor rule, the deck's reach figures: untouched.

**And one bug the check found**

`useBack` recorded the landing route at the first screen that carried a back
arrow. Home carries none, so on the demo's own path the first PDP became "the
route this document opened at" — and reaching that same garment again from the
wishlist, which is a rehearsed move, sent the arrow home instead of back. Fixed
by recording it in the root layout, where every screen mounts (`EntryRoute` in
`lib/useBack.tsx`), with an E6 check for the second visit.

### From P7 — 28–29 August

The build half of the last phase, finished **six days before the 4 September
deadline**. Everything below is code and documents; the human half of the
release gate is the table in *What E7 still wants*, near the top.


- **`/_specimen` is deleted, and its two evals got stronger.** The dev-only token
  page is gone; E0 now reads every colour token off `/` and builds its own
  two-weight type sample inside the test. A token that resolves on a proof
  surface and never reaches a real screen used to pass — it cannot now. The
  "nothing links to the specimen" check became **"nothing links into
  `?debug=1`"**, on home and on a PDP, which is P7's own instruction to confirm
  the instrument is unreachable by tapping.
- **The QR beside the frame is built, and it is not the thing §12 imagined.**
  That section wanted a code the room could scan mid-presentation. Measured, a
  code a room can scan from their seats is ~260px — two-thirds the width of the
  phone, sitting beside it, and an instruction to take your phone out while
  somebody is talking. **The case worth serving is the opposite one:** the link
  travels in a deck and somebody opens it alone on a 27-inch monitor, which is a
  phone app being judged in the wrong medium, with nobody there to say so.

  So: **closed by default**, a labelled pill reading *Open on your phone*
  top-right of the ground, one click from a 148px code, absent below 640px and
  absent from the rotation refusal. A refresh returns it to the quiet state,
  which matters because refreshing is how the demo resets itself.

  `components/shell/qr-code.ts` is generated once and committed — the artefact
  makes no runtime network call, so a hosted image would be a dependency that can
  stop resolving mid-presentation. The dependency used to generate it was removed
  again. **It is drawn in `--grey-900`, not black**, and that was verified rather
  than assumed: the grid was rasterised at that value and decoded with jsQR, and
  then **a screenshot of the running page was decoded too**, which is the claim
  that counts — a camera sees the rendered SVG, not the string. 148px is 37
  modules × 4px exactly, quiet zone included, so no module rounds wider than its
  neighbour.
- **`Docs/walkthrough.md` is the scripted run**, which did not exist in writing
  before. Nine beats, the three moments worth keeping if it has to be cut short,
  what to say when someone takes the phone, and the list of things that are
  deliberately marks. Every sentence in it was read off the running app, not off
  the sweep — which caught two: Tier 1's sub-line is *"Compared with the one you
  bought in April · Change"*, and the switcher's lists are headed `COMPARING
  WITH` and `SHOPPING FOR`.
- **One thing the walkthrough surfaced that no document had noticed.** Switching
  to Amma on the Roadster leaves **Myntra's size card still reading `We Suggest
  Size 32`** while ours becomes an invitation. That is correct — with no history
  the size card falls back to the median available size, and 32 is the median
  here — but it looks like a bug if it is noticed cold. It is now a line in the
  script: Myntra's card never goes silent, ours declines, two defensible answers
  to the same missing data.
- **Three drifted document lines were corrected, not just noted.**
  `evals.md` §6.3 and `architectureplan.md` §8.1 said Tier 1 sits *between*
  `Select Size` and the chips; both now say **below**, which is where the build
  has always put it and what `reference-capture.md` §22 settles.
  `implementationplan.md` §149 said the same and now agrees. The capture's own
  §22 line is untouched — it describes State A, the invitation, which really does
  sit above the chips.

### Settled by Arvind at P7 — 28 August

- **Vercel Deployment Protection stays off.** A login wall would block the QR, a
  phone handed across a table, and E7's own "opens cold on a phone that has never
  seen it, on mobile data". `robots.txt` and `noindex` already keep it out of
  search; the accepted exposure is that a forwarded link works.
- **The bare word "you" is confirmed as built** — the open item since 28 Aug is
  closed. `lib/content-rules.ts` bans the body phrases (`your size`, `fits you`,
  `your shape`) and lets the feature name the garment its owner bought:
  *"20% lighter than your Levis 511 jeans."* `evals.md` §4.3 now records the
  reading beneath its own table, so the next reader does not re-derive it.
- **The QR is a handoff, not a room device** — see above.

## Open, unresolved

- ~~**The bare word "you" is implemented as permitted, and unconfirmed.**~~
  **Closed at P7** — confirmed as built. `evals.md` §4.3 carries the reading now.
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
- ~~**The delivery address is deliberately incomplete.**~~ **Closed 28 Aug** —
  Arvind supplied a persona and a full address, so `SHIPPING_ADDRESS` now carries
  both and the checkout's card is complete. The one field still absent is the
  phone number, and it stays absent: none was given, and a contact number is the
  one part of an address that could be dialled.
- **The four dead pills on the listing bar.** A category screen
  (`/c/jeans`, reached from home's `Shop By Category`) carries a row of pills:
  `Sort` works and opens Myntra's six sort options; `Filters`, `Size`, `Brand`
  and `Colour` beside it are drawn and not wired — tapping them does nothing and
  nothing highlights. They are there because the bar is unrecognisable without
  them, and they are dead because a size or brand filter over fifteen garments
  empties the grid on the second tap. **Arvind saw them on 28 Aug and left them
  as they are for now** — the alternative is removing the four pills, which is a
  one-line change in `components/listing/parts.tsx`.
- **The profile pills on an order card are display-only.** Every order in
  `/profile/orders` ends with *"Who is this purchased for?"* and a violet
  `Arvind` pill next to `Add Profile` — real Myntra copy
  (`reference-capture.md` §18), and the visible proof that the attribution
  filter reads a field Myntra already populates. Tapping them does nothing.
  Making them live would let the room reassign an order to another person and
  watch a comparison change two screens away, which is a good demo moment with
  no undo and no confirmation step. **Raised 28 Aug; Arvind left it as a
  display.**
- **Reach is unquantified.** The feature needs a kept, same-garment-type,
  same-profile order within 18 months, and no document says what share of PDP
  views that covers. `problemstatement.md` quantifies reach everywhere else
  (14% / 34%), so the deck will look inconsistent without a figure here.

  **Raised again at P7 and still open.** Note what it is *not*: the 14% / 34%
  figures are demand-side, the share of shopper doubts this capability answers.
  This is the supply-side question — of the PDP views where the feature would be
  wanted, on how many does a usable anchor exist. It **cannot be computed
  honestly from fifteen mock garments.** What it can have is a sensitivity table
  against Myntra's own category repeat-purchase rate, with the assumptions on the
  face of it, which is a defensible answer rather than a guess.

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

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
