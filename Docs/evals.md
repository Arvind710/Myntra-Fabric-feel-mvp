# evals.md — Feels Like

Document 4 of 5. Follows `problemstatement.md` → `architectureplan.md` → `edgecase.md`. Precedes `implementationplan.md`.

---

## 1. The one thing this document must not do

`problemstatement.md` §11.4 identifies the field's twenty-year error: the literature kept **perceived diagnosticity** — whether shoppers *believe* they were helped — and dropped actual product knowledge. A field optimising for felt helpfulness would never have detected that partial answers convert worse than none.

> **No eval in this document may reduce to "does this feel good."**

There is a live irony to hold onto. The artefact **renders Myntra's own "Do you find this helpful? Yes / No"** in Tier 2, because it is their established pattern and omitting it would break fidelity (`reference-capture.md` §23). We render it. We do not treat it as a measure. That distinction is itself a slide.

---

## 2. Two things are being evaluated, and they are not the same

| | Prototype evals — **this document** | Product metrics — `problemstatement.md` §14 |
|---|---|---|
| Question | Is the artefact correct, faithful and unbreakable? | Does the feature move decisions? |
| Measurable now | Yes | **No** — needs real users and real traffic |
| Owner | The build | The deck's success-metrics slide |

**The prototype cannot measure resolution rates.** What it can do is make them *measurable* — instrument the events that a real deployment would read, and show leadership that the measurement plan is real. Anything beyond that is theatre.

---

## 3. Four layers

```
L1  ENGINE          pure functions, deterministic, automated          ← must be 100%
L2  CATALOGUE SWEEP every product × every anchor, every cell reviewed ← the centrepiece
L3  FIDELITY        does it read as Myntra                            ← human, checklist
L4  DEMO INTEGRITY  survives an unrehearsed tap                       ← must be 100%
```

L1 and L4 are pass/fail gates. L2 is a judgment exercise with a written rubric. L3 is a checklist against `reference-capture.md`.

---

## 4. L1 — engine evals

`lib/engine` is pure and has no React import (`architectureplan.md` §15), which is what makes this cheap.

### 4.1 Anchor selection

Golden cases, each asserting one rule from `edgecase.md` §4–5.

| # | Setup | Expected |
|---|---|---|
| A1 | Jeans viewed; wardrobe has jeans + a tee | Jeans chosen |
| A2 | Wardrobe jeans were **returned** (`Refund Credited`) | Not eligible → next candidate or invite |
| A3 | Wardrobe jeans were **cancelled** | Not eligible |
| A4 | Wardrobe jeans still **in transit** | Not eligible |
| A5 | Jeans bought for a **different profile** | Not eligible |
| A6 | Wardrobe holds a trimmer, aloe gel, sneakers only | Invisible to the engine → `INVITE_NO_HISTORY` |
| A7 | Two equally similar jeans | Memory strength breaks the tie; **stable across reloads** |
| A8 | Only one eligible garment | Chosen; **switcher suppressed** |
| A9 | Same SKU already owned | `OWNED` |
| A10 | Same product, different size | `OWNED` |
| A11 | Same product, different colourway | Colour axis only |
| A12 | Anchor older than `MEMORY_HORIZON_MONTHS` | Excluded from default; **still offered in the switcher** |
| A13 | Hoodie viewed; wardrobe has a sweatshirt | Eligible on weight and thickness only |
| A14 | Jeans viewed; wardrobe has a tee only | **Not** eligible cross-type → invite |

### 4.2 Render state

One case per row of the `edgecase.md` §3 truth table — all six, including the three silent rows. **The silent rows are the ones most likely to regress**, because nothing visibly breaks when they do.

### 4.3 Sentence generation — automated content rules

These are absolute. Any failure is a build failure.

| Check | Rule |
|---|---|
| **Claim count** | ≤ 2 per sentence (`edgecase.md` §6.1) |
| **Banned evaluatives** | `better · worse · superior · inferior · cheap · premium · quality · flimsy · poor · best` — the word *premium* appears in real listing copy, so this check runs on generated text only, never on catalogue strings |
| **Banned absolutes** | no `GSM`, `SPI`, `Martindale`, `oz`, `rubs`, `denier`, `thread count`; regex for a bare number followed by a fabric unit |
| **Confidence floor** | no axis below `medium` may appear |
| **Anchor named** | every verdict names the anchor garment |
| **Short name only** | the full listing title never appears in the sentence (`edgecase.md` §6.4) |
| **No body reference** | none of `your body · your size · fit you · your shape` in a fabric verdict — that is L2 and a different product |

**On the bare word `you` — settled 28 Aug, confirmed at P7.** The table above once
banned it outright, which this document's own model sentences break: *"the Levi's
501 you bought in March"*. Read literally the ban would forbid naming the garment
its owner bought, which is the thing that makes a comparison land at all — and
`problemstatement.md` writes its headline example the same way. So what is banned
is **the body**, and `lib/content-rules.ts` checks the phrases rather than the
pronoun. The possessive stays: *"20% lighter than your Levis 511 jeans."*
| **No durability claim** | none of `last · lasts · durable · long-lasting · hard-wearing` |

### 4.4 Number formatting

| Input | Expected |
|---|---|
| 20.8% lighter | `20% lighter` |
| 2.1× stretch | `twice the stretch` |
| 3.0× stretch | `three times the stretch` |
| 2.6× stretch | `2.5 times` — ratios ≥ 2.5 render numerically |
| 4% vs 2% elastane | `twice the stretch`, never `2% more elastane` |
| delta = 0 | axis dropped silently |
| delta below floor | axis dropped |
| delta above ceiling | axis dropped **and logged** |

### 4.5 Determinism

The demo is a performance; the same tap must produce the same words every time.

- Same inputs → byte-identical output, 100 runs
- No `Math.random`, no `Date.now()` anywhere in `lib/engine` — **assert by static check, not by hope** (`edgecase.md` §9)
- Anchor tie-breaks stable across process restarts
- Seeded order dates derive from a fixed epoch; the sweep re-runs identically in three months

---

## 5. L2 — the catalogue sweep

The centrepiece, and the thing that would catch what unit tests cannot: a sentence that is technically valid and reads badly.

### 5.1 Method

Generate **every reachable comparison** — each catalogue product against each eligible wardrobe garment, plus each product's default anchor — and emit a Markdown report:

```
product · anchor · state · sentence · axes used · confidence · gate reason
```

Every cell is read by a human. There is no sampling. At 10 products and ~8 wardrobe items the matrix is small enough that full review is cheaper than arguing about a sample.

### 5.2 Rubric

Four questions per sentence. The first two are pass/fail; the last two are judgment.

| # | Question | Bar |
|---|---|---|
| R1 | **Is it true** given the mock data? | 100% |
| R2 | **Is it free of evaluative and absolute language?** | 100% — automated, but re-read anyway |
| R3 | **Would a shopper understand it without re-reading?** | ≥ 90% |
| R4 | **Would it change a decision** — or is it noise? | ≥ 75% |

**R4 is the important one and the hardest.** It is the written form of the finding that partial answers convert worse than none. A sentence that is true, legible and useless is a **fragment**, and shipping fragments is the failure mode this entire project exists to avoid. When a cell fails R4, the fix is usually to raise that axis's legibility floor, not to reword.

### 5.3 Thresholds — set here, tuned by the sweep

Left open in `edgecase.md` §13. Starting values, to be moved based on R4 failures:

| Axis | Legibility floor | Sanity ceiling |
|---|---|---|
| Weight | 8% | 200% |
| Thickness | 10% | 200% |
| Stretch | 1.5× or 25% | 5× |
| Opacity | 10 points | — |
| Structure | 1 ordinal step | 3 steps |
| Colour | ΔE ≥ 5 (LAB) | — |

ΔE of 2–3 is around the just-noticeable threshold; 5 is where a difference reads as deliberate rather than as a rendering artefact. Below the floor the axis is dropped; if all drop, the state is `VERDICT_SIMILAR`, which is a success (`edgecase.md` §2).

### 5.4 Coverage requirements

The sweep must contain at least one of each:

- All three verdict shapes — contrast, similar, caution
- Both invite states
- `OWNED`
- `SILENT` from thin catalogue data — **the deliberate demonstration product**
- A colour-only verdict
- A cross-type verdict (hoodie ↔ sweatshirt)
- A repeat-purchase anchor
- A near-identical verdict

**If a state is unreachable in the catalogue, the catalogue is wrong**, not the eval. Fix the data.

---

## 6. L3 — fidelity

Human, checklist-driven, against `reference-capture.md`.

### 6.1 Token conformance

| Check | Source |
|---|---|
| Every colour used appears in the verified palette | §3 |
| Figtree loaded, Regular + Bold, Myntra's own fallback stack | §2 |
| Discount is **orange** on grids, **green** in wishlist | §16 |
| The feature uses the **violet/lavender** family, never pink | §22 |
| Pink reserved for commerce — CTAs, links, active states | §22 |

### 6.2 Per-screen checklist

Side-by-side against the screenshots. For each of the **twelve** screens — `Review Order` joined them on 28 Aug (`reference-capture.md` §27) — plus the **size sheet** (§26), which is not a route but is captured and is on the purchase path: section order · component presence · spacing rhythm · type scale · icon set · empty and loading states.

**PDP gets its own line-by-line pass** against the captured order in §21 — it is the screen leadership will look at longest.

### 6.3 The feature's own fidelity

The strictest checks in the document, because this is where a mock betrays itself:

- Tier 1 sits **below the size chips**, exactly where Myntra's own size *verdict* sits. Corrected at P7: this line and `architectureplan.md` §8.1 had drifted from `context.md` §2.1, and `reference-capture.md` §22 settles it — the real app puts its **invitation** above the chips (State A) and its **verdict** below them (State B, `We Suggest Size XS`), and what we render is a verdict
- Tier 1 renders **without a size selected**
- Tier 2 mirrors the explainer sheet element for element: opening pill · profile switcher top-right · prose paragraph · evidence rows with violet icon tiles · `Generated By AI` · helpfulness question · full-width pink dismiss
- The anchor switcher uses the app's existing profile-switcher control
- Diverging bars: zero at the owned garment, ≤ 3 rows, **never normalised, never a radar**

### 6.4 The squint test

View each screen at 25% and beside a real screenshot. If the eye can tell which is which in under two seconds, something structural is wrong — usually spacing or type weight, rarely colour.

---

## 7. L4 — demo integrity

Every item from `edgecase.md` §9. All pass/fail.

### 7.1 Route coverage — automated

**Assert that every tappable element resolves.** Crawl from `/`, follow everything clickable, assert no 404, no blank render, no console error. Zero tolerance: an executive finding a dead tap costs more than any bug in the engine.

Elements that are intentionally inert (`fwd`, `LUXE`) must be **provably non-tappable**, not merely unhandled.

### 7.2 Error injection

Force a throw inside the engine and assert the PDP renders **as a clean Myntra PDP with no feature** — never a broken card, never a stack trace (`edgecase.md` E5).

### 7.3 Cold open

Fresh browser, no storage, airplane mode after first load. Full narrative path: home → PDP → verdict → sheet → switch anchor → add to bag → checkout → order → the bought item appears as an anchor elsewhere. **This is the rehearsed run and it must pass on every push to `main`.**

### 7.4 Device matrix

| Target | Check |
|---|---|
| iPhone SE class | Tier 1 at two lines must not push the CTA below the fold |
| iPhone Pro class | Baseline — matches the capture device |
| Desktop ≥ 640px | Device frame, ≥ 44px targets |
| Landscape on a phone | **The rotate prompt renders and the frame does not.** Refusal, not reflow (`edgecase.md` §9). Asserting "no horizontal scroll" alone passed while the app was visibly broken |
| Landscape on a tablet | Frame still renders — the prompt is scoped to phones by height |
| iOS text scaled up | Tier 1 wraps, never clips |

### 7.5 Projector

Colour swatches on a low-contrast projector, plus a colour-blind simulation pass. **Tone words must carry the meaning without the swatch** (`edgecase.md` §7).

---

## 8. Instrumentation

The `?debug=1` overlay (`architectureplan.md` §14) is the instrument for L1 and L2 — anchor chosen and why, per-axis deltas and confidence, axes used in the sentence, gate pass/fail reason.

**Build it before the engine is finished**, not after. Retrofitting it means debugging the comparison logic by reading source, across ten products, under deadline.

Separately, the artefact should emit the **events a real deployment would read** — verdict shown, sheet opened, anchor switched, added to bag after a verdict. Not to measure anything here; to make the success-metrics slide concrete rather than aspirational.

---

## 9. Gates

**Before every push to `main`**
- L1 fully green
- L4 §7.1 route coverage green
- L4 §7.3 cold-open narrative path green
- `main` is demo-able — if it doesn't run, it doesn't merge

**Before the artefact is shown to anyone**
- L2 sweep fully reviewed; R1 and R2 at 100%, R3 ≥ 90%, R4 ≥ 75%
- L3 checklist complete for all **twelve** screens, and for the size sheet
- All six DEMO-CRITICAL items from `edgecase.md` §11 verified
- One rehearsed end-to-end run on the actual presentation hardware
- A tagged release, so there is a known-good commit to roll back to

---

## 9a. E8 — the two purchase paths

Added 28 August, when `reference-capture.md` §26–27 arrived. It has its own
section rather than a few more rows in E6 because these are the only screens in
the artefact where being wrong costs the shopper **money** rather than
credibility, and because the bug that prompted them — Buy Now checking out the
whole bag — was invisible to every eval we had.

Every row of `edgecase.md` §11a, and these in particular:

### The size sheet

- **Opens from both buttons, on any garment with no size chosen**, and is the
  same component with a different CTA — `DONE` from Add to Bag, `Buy Now` from
  Buy Now
- **`DONE` adds to the bag.** The count moves, the sheet closes, the CTA becomes
  `Go to Bag`. One tap
- **The size chosen inside it is the size on the PDP.** Assert the chip behind
  the sheet, not just the sheet's own state
- **Never opens when a size is already chosen** — both buttons act directly
- **Dismissing adds nothing and selects nothing**
- A sold-out chip is struck and cannot be chosen
- The retired `Please select a size` line **no longer exists anywhere**, and the
  eval asserts its absence so it cannot come back alongside the sheet

### Buy Now

- **The bag is untouched.** Put a garment in the bag, Buy Now a different one,
  and assert: the bag count is unchanged, `Review Order` shows one item, and the
  placed order has exactly one line. **This is the regression check for the
  original bug** and the single most important assertion in E8
- **Backing out commits nothing and adds nothing**
- `Review Order` carries every element of §27, in order
- **Every number on it is derived and agrees with every other number**: total
  MRP, discount, platform fee and total amount are one arithmetic; the header's
  `You're saving` equals the price card's; applying the coupon moves the total
  by exactly the coupon's amount, once
- **The profile survives the path.** Buy Now while shopping for Amma and the
  order is Amma's — the DEMO-CRITICAL attribution filter reached through a
  second door
- **One delivery date across the PDP, the sheet and `Review Order`**
- `Change Address`, `All Offers` and `Know More` are marks; `Select` and
  `Confirm & Pay` both reach the payment screen
- A refresh on `Review Order` lands on home, not on an empty screen

**E7 remains the release gate**, and now includes E8.

---

## 10. Tooling — proportionate to eight days

| Layer | Tool | Justification |
|---|---|---|
| L1 | Vitest | Pure functions; cheapest possible value |
| L2 | A Node script emitting Markdown | The output is a **reviewable artefact**, not a pass/fail number. Also worth showing leadership as evidence of rigour |
| L3 | Human, checklist | No tool substitutes for a side-by-side |
| L4 §7.1 | Playwright, one crawl spec | The single highest-value browser test here |
| L4 rest | Manual, scripted | Device and projector checks resist automation and are one-off |

**Deliberately not built:** visual regression snapshots, component-level unit tests, coverage thresholds, CI matrices. This is a prototype with a deadline, and every one of those would buy less than the sweep.

---

## 11. What this cannot tell us

Stated plainly so it is never overclaimed.

- Whether real shoppers resolve their doubt — needs traffic
- Whether conversion moves — needs an experiment
- Whether returns reallocate rather than reduce (`problemstatement.md` §13) — needs quarters
- Whether the predicted attributes are *accurate* — the mock data is authored, so the sweep tests the **engine**, never the prediction. The prediction layer is Myntra's and already exists (`problemstatement.md` §12.3)

**The prototype's claim is narrow and should stay narrow:** this is what it would look like, it behaves correctly everywhere you tap, and here is how you would measure whether it works.

---

## 12. Open

- R4's ≥ 75% bar is a judgment call; revisit after the first sweep
- Whether the sweep report ships as a deck appendix
- Colour-blind simulation tooling — likely a browser extension rather than a build step
