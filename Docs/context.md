# context.md — Feels Like prototype, build context

Fills the `context.md` slot referenced in `PROJECT.md` §17/§18. Everything established in the scoping conversation of 27 Aug 2026, with the reasoning attached, because the reasoning is what's hard to reconstruct.

Read alongside `PROJECT.md` (the research and strategy handover). Section references below (§n) point into it.

Supersedes `gemini-code-1787775905360.txt`. That prompt is kept for provenance only — see §9 for what it got right and what it got wrong.

---

## 1. What this artefact is

**A pitch artefact for Myntra leadership.** A deployed, publicly accessible, interactive mock of the Myntra app with one new capability living inside it.

- No backend, no model, no catalogue integration, no real data
- Its job is to make a room of executives believe the feature already shipped
- "Where would this data come from?" is answered on a **slide** (§12.2), not in code
- Fidelity to the real app is the whole game: if the shell looks off, the audience audits the chrome instead of reacting to the idea

**Shown two ways:** leadership opening a link on their own phones, and projected from the deck on a laptop. Build phone-first, frame it properly on desktop.

**Posture: pure product, no commentary.** No annotations, no before/after toggle, no explainer overlays. It simply looks like Myntra shipped it. All argument lives in the deck.

---

## 2. The feature

The fabric-and-feel counterpart to Myntra's size recommendation.

> Today: *"We recommend Large because this garment is rigid, zero-stretch denim and runs small at the waist."*
> This: *"20% lighter than the Levi's 501 you bought in March, with twice the stretch."*

### 2.1 Two tiers, both native

**Tier 1 — the comparison line.** Sits under the size chips, in the slot the size recommendation occupies. Unbranded, exactly as a size recommendation is unbranded.

- Does **not** require a size to be selected first — fabric does not vary by size
- Names its anchor and lets you change it: *compared with your Levi's 501, March* ▾

**Tier 2 — the `FABRIC & FEEL` section.** Below the fold, alongside `SIZE & FIT` and `PRODUCT DETAILS`. Native vocabulary, native placement.

- **Diverging horizontal bars, zero at the garment you own.** Two or three axes maximum
- **Never** a normalised 0–100 scale — "80 units" is the same referent-free failure as "180 GSM" (§15.5)
- **Never** a radar chart — three axes plus a shape is four things to weigh, which is a fragment generator (§15.5)
- Split colour swatch where colour is the binding doubt
- *The sentence is the answer. The chart is the evidence beneath it.*

### 2.2 Abstention — settled 27 Aug after the PDP capture

The original rule was "render nothing, exactly as the size recommendation behaves." **That premise was false.** Myntra's size recommendation does not go silent — with no history it degrades to an invitation (`reference-capture.md` §22, §24).

**The settled rule:**

> **Invite when the missing piece is the shopper's to supply. Stay silent when it is Myntra's.**

| Situation | Behaviour |
|---|---|
| No purchase history at all | **Invite** — "Tell us what you already own", tap-to-select from catalogue |
| History exists, nothing in this garment type | **Invite, scoped** — "Own a pair of jeans? Tap it and we'll compare" |
| Anchor exists, but the catalogue lacks fabric data for the viewed item | **Silent.** The shopper cannot fix this by tapping anything; asking would be theatre |
| Engine error | **Silent** |

Never an apology, never an empty state, never a "we don't have enough data" card. Confidence in both directions — and the invite grows the reference set, so the gap compounds the moat instead of wasting it.

**Why the invitation is a tap, not a form.** Size Finder asks height, weight, brand, fit and size because *size is relational to a body*. Fabric is relational to *memory* — the only input needed is the identity of one garment the shopper has physically handled. Free text would be actively worse here than for size: a typed brand name does not prove they ever held it, and an anchor with no tactile memory collapses the mechanism in `problemstatement.md` §15.1 step 4. Purchase history proves it; tapping "I own this" mostly proves it.

This also satisfies §15.7 ("abstention must be frequent and unembarrassed").

**Demo consequence:** one product in the catalogue deliberately has no block, so the restraint can be demonstrated by tapping rather than claimed on a slide.

### 2.3 Reach

**PDP and wishlist cards.**

The wishlist carries the unresolved doubt forward (§15.4) — and since the assignment's business metric is a wishlist metric while the drop-off is at Stage C on the item page, this is where the feature touches the brief directly. Name that mismatch out loud in the deck rather than hiding it.

Not on listing grids. Not in the bag.

---

## 3. The anchor-selection rule

The anchor is **named and switchable**. Something has to pick the default, and that rule is visible in the demo, so it is a deliberate design choice.

```
1. HARD FILTER — same garment type
   jeans ↔ jeans. Weight and thickness may cross type (hoodie ↔ sweatshirt).
   Stretch, fit and construction may not.
   Denim vs t-shirt on weight is technically true and useless.

2. EXCLUDE — anything that produced no tactile memory
   returns, cancellations, undelivered orders.            (§15.2)
   You never formed a stable tactile memory of something you sent back.

3. RANK BY MEMORY STRENGTH
   recency · kept not returned · repeat purchase of the same item · reviewed it
   The anchor must be VIVID. §15.1 step 4: a fact without a referent triggers nothing.

4. PICK THE MOST ATTRIBUTE-SIMILAR among those.

5. NOTHING SURVIVES → no block. (§2.2)
```

**On the "tiny delta" worry:** a near-identical anchor is not a failure case. *"Almost exactly like the Levi's you wear constantly"* is one of the strongest purchase signals the feature can produce.

The switcher offers every other eligible garment, ranked the same way. This is also what makes the wardrobe visible as an asset rather than an implementation detail.

---

## 4. The app around it

**Everything on screen is live.** An executive will tap something you did not rehearse.

| Screen | Notes |
|---|---|
| Home | mixed feed, realistic Myntra layout |
| Categories | tiles → listing |
| Listing | product grid |
| Search | working search over the mock catalogue |
| PDP | the feature lives here |
| Wishlist | comparison line on saved item cards |
| Bag | |
| Address | |
| Payment | |
| Order placed | |
| Profile → Orders | the wardrobe / reference set |

**8–12 products**, every one with a complete PDP and a real comparison.

**The loop closes:** the item bought during the demo lands in Orders and becomes available as a future anchor. Today's purchase is tomorrow's reference garment — the compounding argument demonstrated rather than asserted (§15.2).

**Build order when the time comes:** spine first — home → PDP → feature → bag → checkout — so there is always something demo-able. Breadth after.

---

## 5. Catalogue design — why not a single hero

A feature that only ever appears on jeans reads as a denim trick. Each tappable product proves a different tactile dimension:

| Product | Dimension it proves |
|---|---|
| Denim | weight + stretch — the narrative hero, clearest delta |
| Knit tee | opacity + drape — "thinner and more see-through than the tee you bought in June" |
| Hoodie / sweatshirt | thickness + warmth — biggest absolute difference, most visceral |
| Shirt | stiffness + structure — crisp vs soft, unresolvable from a photo |
| One colour-critical item | split swatch against something owned in a similar shade |
| One item with no block | demonstrates abstention (§2.2) |

This covers all three sub-doubts found inside L1 — fabric feel 4, construction 3, colour 2 (§9.5) — rather than only the largest. §9.5's rule: **build at the doubt, instrument at the stage.** The L1 capability reaches 34%; fabric-feel alone reaches 14%.

Mixed home grid. Denim is the **narrative** hero you walk them through, not the only one that works.

---

## 6. Under the hood

**No hardcoded comparison sentences.** They will not survive an unrehearsed tap.

A small **client-side attribute model** across both the catalogue and the wardrobe, generating comparisons on demand:

- Axes: weight, stretch, thickness, opacity, drape/stiffness, colour
- Comparison is computed, not authored
- Confidence per attribute drives whether the block renders at all (§2.2)

Real logic over mock data. Still zero backend.

**Stack:** Next.js on Vercel — needs a public URL hyperlinked from the deck.

---

## 7. Fidelity sourcing

**Use:** Play Store and App Store listing screenshots (official, current, published by Myntra) · real-app flow libraries such as Mobbin · m.myntra.com (their own mobile web, same design system) · app walkthrough video frame grabs.

**Do not use:** Dribbble and Behance "Myntra redesign" concepts. They are polished, they look authoritative, and they are a stranger's opinion of Myntra rather than Myntra. Copying one means showing leadership somebody else's redesign of their own app.

**Product imagery: Myntra's own catalogue images.** Decided 27 Aug. It is an internal pitch of a Myntra feature to Myntra, so it is both the credible choice and the defensible one. Stock photography would read wrong against Myntra's chrome — their catalogue has a distinctive shot style.

**In-product naming:** Myntra's existing vocabulary — `FABRIC & FEEL` as a section peer to `SIZE & FIT`. Tier 1 stays unbranded. "Feels Like" remains the internal / deck name for the concept.

---

## 8. Why this shape and not a spec sheet

The single most important finding in the research, and the thing that rules out the obvious design:

> **Partial resolution converts worse than no resolution.** 3 of 15 (20%) vs 2 of 5 (40%). (§9.6)

The mechanism: each source answers a fragment — composition gives fibre not hand, zoom gives weave not weight, reviews give an opinion not a property. They do not sum, so the search terminates on exhaustion rather than on an answer. *Myntra supplies information to 20 of 29 doubters. It supplies a verdict to 5.*

Therefore any design that adds more fragments is predicted by this data to perform **worse than showing nothing**. Badge rows and gauge panels are fragment factories.

The derivation of what survives (§15.1):

1. Description uncertainty is the binding doubt — 7 of the 12 leaked episodes
2. Partial answers convert worse than none, so more evidence makes it worse
3. Verbal beats pictorial for tactile imagination (§13.3)
4. But a verbal fact with no referent ("180 GSM") triggers nothing
5. **∴ the only remaining construction is a verbal comparison to something the shopper has already touched**

**The moat is the reference set, not the feature.** The feature is trivial to copy; Ajio structurally cannot see what you kept from Myntra (§15.2). It compounds, it cannot be bought, and returns — the biggest cost line in Indian fashion — become the negative anchors.

**The credibility line to protect:** Myntra already predicts stretch coefficient from text attributes, historical returns and computer vision, and surfaces it only as size explainability. *The prediction exists; only the expression is missing* (§12.2). Our contribution is the expression layer. This de-risks the build and is far more defensible than claiming lab data Myntra does not hold.

---

## 9. What was rejected from the Gemini prompt

`gemini-code-1787775905360.txt` predates §15 and violates four of its design laws. Kept for provenance; not the spec.

| Rejected | Why |
|---|---|
| Three trust badges — `[14 SPI] [220 GSM] [True-Color Verified]` | Referent-free spec facts (§15.1 step 4). "True-Color Verified" is an authenticity badge, and seller authenticity scored **0 of 10** (§11) — the most prominent pixels spent on the one doubt nobody had |
| "Digital Quality Passport" gauge panel | Normalised progress bars violate §15.5 outright. Three independent gauges = fragment generator (§9.6) |
| Lab metrics — 14 SPI, 25,000 Martindale rubs | Myntra does not hold lab-tested mechanical data for third-party MSME items (§12.2). Supplier-stated GSM carries ±10–15% tolerance, so self-declaration is not a viable input (§14) |
| The name "Digital Quality Passport" | A DPP is a provenance artefact answering *"is this real"* — the doubt the data says nobody was asking |
| Its silence on abstention | §15.7: a confident wrong verdict is worse than nothing |
| 220 GSM as stated | Never derived, and contradicts the mock data — 9.5 oz/yd² denim is roughly 320 GSM |

**What it got right and was kept:** placement directly under the size selector · three-tier progressive disclosure · the two-object mock data shape (one owned, one viewed) · the split colour swatch · the delta sentence, promoted from a mid-page card to the hero · and its *scope* — fabric, colour and construction together, which is the correct 34% capability rather than the 14% slice.

Its coverage was right. Its encoding was backwards at every layer.

---

## 10. Mock data carried forward

**Reference garment (owned)**
- Levi's 501 Original Fit Jeans · purchased March · `#1d2b45` · 12 oz denim · 2% elastane

**Viewed item**
- Roadster Premium Tapered Denim · `#141f36` · 9.5 oz denim · 4% elastane

Deltas that check out: 9.5 vs 12 oz = **20.8% lighter** ✓ · 4% vs 2% elastane = **twice the stretch** ✓

**Wardrobe:** realistic Indian shopper history — brands Myntra actually carries, plausible order dates and price points. Nothing on the Orders screen may read as placeholder. **Include one returned item**, visibly excluded from the reference set (§15.2).

---

## 11. Success metrics the prototype should make legible

Not "users found it helpful" — that is perceived diagnosticity, the measure that let the field miss this for twenty years (§13.4).

- Share of doubts reaching **fully resolved** — baseline 5 of 29
- **Same-day return to the item** — baseline 4 of 5 among resolved, 1 of 15 among partly
- Purchase within 30 days
- Guardrail: return rate on wishlist-sourced orders, and the return-reason mix shifting from *didn't fit* toward *changed my mind* (§12.3)

---

## 12. Open

- **Segment name** — still open in §4 of PROJECT.md. Not blocking the prototype
- Whether listing pages need working filters and sort, or visual-only
- Final lock of the attribute axis vocabulary (§6)

---

## 13. Build process

Documents in sequence, per the owner's process. This file is the precursor to all of them.

1. `problemstatement.md`
2. `architectureplan.md`
3. `edgecase.md`
4. `evals.md`
5. `implementationplan.md`

Nothing is built until the sequence is complete.

**Status: all five complete as of 27 Aug 2026.** Build starts at P0 of `implementationplan.md`.

**Deadline: 4 September 2026, 3:59 PM IST.** PROJECT.md §17 also has the deck unbuilt, interviews not started and the discovery engine not built.


---

## 14. Repository and delivery

**`github.com/Arvind710/Myntra-Fabric-feel-mvp` — private.**

Private is not incidental. §7 uses Myntra's own catalogue imagery on the reasoning that this is an internal pitch of a Myntra feature to Myntra; a public repo would be redistribution well beyond that and would undercut the justification. Same logic drives `robots.txt` disallow and `noindex` on the deployment.

**Continuous delivery, decided 27 Aug.** Push to `main` → Vercel builds → live URL. Never a big-bang integration on the last day. The production URL is stable from day one and goes into the deck once. Every phase exit is tagged, so there is always a known-good commit to roll back to.

Toolchain present: Node v24, `gh` authenticated as `Arvind710`, Vercel CLI installed. Vercel linking waits for the P0 scaffold — an empty project would deploy nothing.

**Documents, in order:** `problemstatement.md` → `architectureplan.md` → `edgecase.md` → `evals.md` → `implementationplan.md`. All five written and pushed. `reference-capture.md` holds the verified Myntra UI facts and supersedes any reconstructed value elsewhere.

---

## 15. What Myntra would actually have to build

Asked and answered 27 Aug. Not currently in any other document, and it belongs on a solution-space slide.

**The prototype is a frontend, but it is a mock, not a foundation.** Our shell is Next.js; Myntra's app is React Native assembling server-driven widgets. None of the component code would be reused.

**What does transfer is the specification, not the React** — the anchor-selection rule, the gate conditions, the two-claim cap, the invite-or-silence table, the legibility thresholds, the copy constraints. Those are language-agnostic decision rules and they are the real output of this work. The components are disposable.

**Attaching a backend would not get you close.** The missing piece is not plumbing — it is the attribute data. The engine consumes six axes with per-axis confidence; the live PDP carries `80% Premium Cotton, 17% Polyester & 3% Elastane` and nothing else. Fibre, not hand.

| Piece | Owner | Exists today? |
|---|---|---|
| Tactile attribute prediction — six axes with confidence | ML / data | **Partly** — stretch coefficient already predicted for size-and-fit |
| Anchor selection over order history | Backend | Reads data they already hold — orders, profiles, retained-vs-returned |
| Verdict generation | Backend / LLM | **Yes** — the size explainer is visibly LLM-written prose |
| The widget itself | Frontend | No — and it is small. One widget in an existing list |
| Serving it into the PDP | Backend | **Yes** — widget assembly is how their PDP already works |

**Three of five already exist in some form.** That is §8's "the prediction exists, only the expression is missing", stated as a build decomposition.

### 15.1 How to say this in the room — and how not to

**Do not say "it's basically a frontend job."**

Two reasons. It is not true at the scale that matters: extending a stretch-coefficient predictor built for sizing into six calibrated tactile axes, with confidence good enough to gate on, is plausibly a quarter rather than a sprint. And leadership hears *"you haven't thought about the hard part."*

**Name the prediction layer first, unprompted, then show that most of it already exists:**

> **"The expensive half is built. What's missing is the sentence."**

Far stronger than being caught calling a data problem a UI problem. It is also why the prototype earns its keep — the cheapest possible way to make leadership want the expensive half to exist.

---

## 16. Effort

Estimated 27 Aug, for the artefact only.

| | |
|---|---|
| Build time | 8–11 hours |
| Owner review at phase gates | ~1.5 hours, mostly the L2 sweep |
| Fidelity rework | 1–2 hours — **the main variable** |
| **Elapsed, working straight through** | **11–14 hours** |
| **Demo-able at P3** | **4–5 hours in** |

Engine logic is well-specified enough to estimate confidently. **Fidelity is the unpredictable part** — matching spacing rhythm and type weight against the screenshots means run, screenshot, compare, adjust, and that loop can want three passes instead of one. If anything doubles it is P3 and P4.

**Protect P6 and P7.** They are the last two hours and they are what guards the room — the six DEMO-CRITICAL items, the device matrix, the rehearsed run. If something must be rushed at hour thirteen, cut from the descope ladder in `implementationplan.md` §11 instead.
