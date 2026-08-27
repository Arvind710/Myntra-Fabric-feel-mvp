# edgecase.md — Feels Like

Document 3 of 5. Follows `problemstatement.md` and `architectureplan.md`. Precedes `evals.md` → `implementationplan.md`.

Two audiences, and they demand different things:

- **The engine** must never produce a comparison that is wrong, meaningless, or legally exposed
- **The demo** must never break, dead-end or look unfinished while three executives are holding the phone

Every case below carries a **behaviour** (what happens) and a **severity** (what it costs if we get it wrong). Cases marked **DEMO-CRITICAL** must be handled before the artefact is shown; the rest are correctness work.

---

## 1. The governing principles

Five rules. Every case in this document resolves to one of them.

| # | Rule |
|---|---|
| **E1** | **Silence is always a valid output.** No case may force a verdict |
| **E2** | **Never a fragment.** If we cannot produce a verdict, we produce nothing — not a partial one (`problemstatement.md` §7) |
| **E3** | **Comparative, never evaluative.** "Lighter" is an observation. "Better" is a claim we cannot make and Myntra cannot carry (§6) |
| **E4** | **No absolute specification claims.** The liability slip in `problemstatement.md` §12.2 works only if we never state the garment's properties, only its relation to one the shopper owns |
| **E5** | **A visible error is worse than no feature.** Every failure path renders as absence, styled identically to a legitimate silence |

---

## 2. Render states — the complete set

The engine resolves to exactly one of these. There are no others.

| State | Trigger | Renders |
|---|---|---|
| `VERDICT_CONTRAST` | ≥1 delta above the legibility floor | *"20% lighter than the Levi's 501 you bought in March, with twice the stretch."* |
| `VERDICT_SIMILAR` | all deltas below the floor | *"Almost exactly like the Levi's 501 you wear all the time."* |
| `VERDICT_CAUTION` | a delta crosses a category concern threshold | *"Noticeably thinner and more see-through than the tee you bought in June."* |
| `OWNED` | the shopper already owns this exact SKU | *"You already own this in 32, bought in March."* |
| `INVITE_NO_HISTORY` | no eligible orders at all | *"Tell us what you already own and we'll compare the feel."* |
| `INVITE_NO_TYPE` | orders exist, none in this garment type | *"Own a pair of jeans? Tap it and we'll compare."* |
| `SILENT` | catalogue data insufficient · error · out of scope | nothing |

**`VERDICT_SIMILAR` is a success state**, not a fallback. *"Almost exactly like the jeans you wear constantly"* is one of the strongest purchase signals available (`context.md` §3).

---

## 3. The invite-or-silence truth table

Implements the decision settled 27 Aug (`context.md` §2.2): **invite when the missing piece is the shopper's to supply; stay silent when it is Myntra's.**

| Viewed item has fabric data | Shopper has eligible history | In this garment type | → State |
|:---:|:---:|:---:|---|
| ✅ | ✅ | ✅ | `VERDICT_*` |
| ✅ | ✅ | ❌ | `INVITE_NO_TYPE` |
| ✅ | ❌ | — | `INVITE_NO_HISTORY` |
| ❌ | ✅ | ✅ | **`SILENT`** |
| ❌ | ✅ | ❌ | **`SILENT`** |
| ❌ | ❌ | — | **`SILENT`** |

**Read the bottom three rows carefully.** When the viewed item has no fabric data, we stay silent *even when the shopper could supply an anchor* — because supplying it would not produce a comparison. Inviting there would be theatre: work requested that cannot help. That asymmetry is the whole rule.

**One product in the demo catalogue sits deliberately in row 4** so the restraint can be demonstrated by tapping (`context.md` §2.2).

---

## 4. Wardrobe eligibility

### 4.1 Order status

Myntra's own vocabulary, captured in `reference-capture.md` §17:

| Status | Eligible | Why |
|---|:---:|---|
| `Delivered` | ✅ | Held it |
| `Delivered (Replacement)` | ✅ | Held it |
| `Cancelled` | ❌ | Never arrived |
| `Refund Credited` (a return) | ❌ | **No stable tactile memory of something sent back** (`problemstatement.md` §15.2) |
| `In transit` | ❌ | Not yet held |

**Enforced structurally, not by a check** — the wardrobe is a selector over orders, so no code path can reach an ineligible garment (`architectureplan.md` §6.4).

### 4.2 Profile attribution

Every order carries *"Who is this purchased for?"* (`reference-capture.md` §18). The filter `purchasedFor === activeProfile` is **mandatory**.

**Failure if omitted:** comparing a man's jeans against a kurta bought for his mother. **DEMO-CRITICAL** — this is the single most embarrassing output the feature could produce in front of leadership.

### 4.3 Category

The real order history contains a beard trimmer, aloe vera gel and sneakers. None of these has a hand-feel.

| Category | Eligible as anchor |
|---|:---:|
| Apparel — tops, bottoms, dresses, outerwear, knitwear | ✅ |
| Footwear | ❌ — the tactile question is construction and cushioning, a different product |
| Beauty, personal care, home, electronics | ❌ |
| Accessories — bags, belts, watches | ❌ |
| Innerwear, sleepwear | ✅ — but never as a cross-type anchor for outerwear |

**Non-apparel must be invisible to the engine entirely** — not filtered out at the last step, but absent from the wardrobe selector.

### 4.4 Memory decay

Beyond `MEMORY_HORIZON_MONTHS`, a garment is a weak referent, and a weak referent breaks the mechanism. Excluded from *default* anchor selection.

**But still offered in the switcher**, marked with its date. The shopper knows what they remember better than a constant does.

---

## 5. Anchor selection

| Case | Behaviour |
|---|---|
| **No eligible garment** | `INVITE_NO_HISTORY` or `INVITE_NO_TYPE` per §3 |
| **Exactly one eligible** | Use it. **Suppress the switcher** — a picker with one option looks broken |
| **Tie on similarity** | Break by memory strength (recency → kept → repeat → reviewed). Then by order id, so the demo is deterministic across reloads |
| **Anchor is the same SKU** | → `OWNED`. Never compare a garment to itself |
| **Anchor is the same product, different size** | → `OWNED`. Fabric does not vary by size |
| **Anchor is the same product, different colourway** | Valid — but only the colour axis has a non-zero delta. Render colour-only, or `VERDICT_SIMILAR` if colour is also close |
| **Anchor bought twice** (repeat purchase) | Strongest possible memory signal. Rank first, and it is worth saying so: *"the jeans you've bought twice"* |
| **Cross-type request** | Permitted only on transferable axes — weight and thickness may cross related types (hoodie ↔ sweatshirt); stretch, structure and construction may not |
| **Shopper switches anchor** | Recompute everything. **Never** re-render the old sentence against the new anchor name — a stale sentence with a fresh anchor is a lie, and it is the most likely bug in this feature |

---

## 6. Sentence generation

### 6.1 Hard content rules

| Rule | Rationale |
|---|---|
| **Never evaluative** — no "better", "worse", "superior", "cheap", "premium" | E3. Myntra cannot disparage a seller's product, and quality is not what we measure |
| **Never absolute** — no "220 GSM", "14 SPI", "25,000 rubs" | E4. Absolute figures are specification claims and reopen the liability the relative framing avoids (`problemstatement.md` §12.2) |
| **Never more than two claims** | E2 |
| **Never a claim below `medium` confidence** | A confident wrong verdict is worse than nothing (`problemstatement.md` §17) |
| **Name the anchor by the shopper's own words** — brand + product, as it appears in their orders | It is their garment; the referent must be unmistakable |

### 6.2 The caution case is the delicate one

`VERDICT_CAUTION` tells a shopper something is thinner, sheerer or flimsier than what they own. That is a warn-off on a seller's listing.

**It stays neutral-descriptive and never editorialises:**

- ✅ *"Noticeably thinner and more see-through than the tee you bought in June."*
- ❌ *"Much flimsier than your usual tees."*
- ❌ *"Lower quality than the tee you bought in June."*

Same fact, no judgment. The shopper draws the conclusion; we supply the comparison. This is also the honest position: thinner is not worse — for a summer tee it may be exactly right.

### 6.3 Numbers

| Case | Behaviour |
|---|---|
| 20.8% lighter | → **"20% lighter."** Round to 5 |
| 2.1× stretch | → **"twice the stretch."** Ratios under 2.5 render as words |
| 4% vs 2% elastane | → **"twice the stretch"**, never "2% more elastane" — that is a spec (E4) |
| Delta < legibility floor | Drop the axis. If all drop → `VERDICT_SIMILAR` |
| Delta > sanity ceiling | **Suspect data.** Drop the axis and log. A "300% heavier" pair of jeans is a bad record, not a finding |
| Delta exactly at zero | Drop the axis silently |
| Contradictory axes (lighter *and* thicker) | Physically possible — a lofty open knit. Permitted, but only if both are ≥ `high` confidence; otherwise keep the stronger one alone |

### 6.4 Text length

Brand and product names in the real catalogue run long — *"The Pant Project Men Indigo Blue Slim Fit Stretchable Cotton Jeans."*

- The sentence uses a **short anchor name** — brand + garment type ("your Levi's 501"), never the full listing title
- Tier 1 wraps to a maximum of two lines, then truncates the *anchor phrase*, never the verdict
- The verdict clause is never truncated. If it cannot fit, the axis with the weaker score is dropped and the sentence regenerates

---

## 7. Colour

| Case | Behaviour |
|---|---|
| **Same colour family, small ΔE** | Drop the axis. "Slightly bluer" is a fragment |
| **Colour is the only live axis** | Valid verdict — colour was 2 of 10 inside L1 |
| **Anchor colour unknown** | Drop the axis; never guess a hex |
| **Multi-colour, print or pattern** | Excluded. A dominant hex misrepresents a print, and the swatch would be a lie |
| **Projector distortion** | **Never rely on the swatch alone.** Tone words always accompany it — "a touch deeper and cooler" survives a bad projector; two similar blue rectangles do not. **DEMO-CRITICAL** |
| **Colour-blind viewers** | Same mitigation. The deck brief requires a colour-blind-safe palette, and the swatch pair is the one place this feature could fail it |

Comparison happens in **LAB**, not RGB — perceptual difference, not arithmetic difference (`architectureplan.md` §6.3).

---

## 8. Surface-specific cases

### 8.1 PDP

| Case | Behaviour |
|---|---|
| No size selected | Feature renders anyway — fabric does not vary by size |
| All sizes out of stock | Feature still renders. The doubt is real even when the purchase isn't available today |
| Single size / free size | No effect |
| Product has colour variants | Switching colourway recomputes the colour axis only |
| Shopper already owns it | `OWNED` replaces the verdict entirely |

### 8.2 Wishlist card

| Case | Behaviour |
|---|---|
| Out of stock | **Suppress.** The card already shows `OUT OF STOCK` and a `Similar` button; a comparison there is noise |
| Long card, many items | One line, no chart, no switcher. Placement: between the price row and the `Delivery on …` line — the only free band (`reference-capture.md` §15) |
| No verdict available | Suppress silently. **Never invite from a list** — the invitation belongs on the PDP where attention is |

### 8.3 The loop

Buying during the demo appends an order, which the wardrobe selector picks up, making it available as an anchor elsewhere (`architectureplan.md` §9).

| Case | Behaviour |
|---|---|
| Bought item becomes an anchor immediately | Intended. This is the compounding argument, demonstrated |
| Bought item is the abstention product | It joins the wardrobe as an anchor even though it had no verdict of its own. Correct — owning it creates a memory regardless |
| Shopper buys, then views the same PDP | → `OWNED` |

---

## 9. Demo integrity — **all DEMO-CRITICAL**

The artefact is handled by executives who did not rehearse.

| Case | Behaviour |
|---|---|
| **Tap on a product with no verdict** | Renders as a normal Myntra PDP. Indistinguishable from restraint, because it *is* restraint |
| **Tap anything non-apparel** | Full working PDP, no feature. Never a broken block |
| **Any engine exception** | `ErrorBoundary` renders absence. Never a broken card, never a stack trace (E5) |
| **Missing image** | Neutral placeholder in Myntra's grey, never a broken-image glyph |
| **Order references a missing product** | The order is silently absent from the list and from the wardrobe. **Corrected 28 Aug at P6**: this row read *"order card renders"*, and the build does not render it — every field on an order card except the status comes from the product, so what would render is a card with no photograph, no title, no size and no price, which is the broken card this whole table exists to prevent. Absence is the same answer the feature gives everywhere else it has nothing to say. The wardrobe half is unchanged and is what mattered: `wardrobe()` drops the order rather than dereferencing it |
| **Refresh mid-demo** | State resets to the rehearsed baseline. Deliberate — self-healing |
| **Two people open the link at once** | Independent sessions. No shared state exists |
| **Opened cold a week later** | Identical to opening it now. Nothing expires, no dates drift into nonsense — **relative dates in seeded orders are computed from a fixed epoch, never from `Date.now()`** |
| **Airplane mode / conference wifi fails** | Everything is local; nothing to fetch (`architectureplan.md` §13) |
| **Landscape rotation** | **Refused, not reflowed.** Myntra's app is portrait-locked, as every shopping app is, so a landscape layout would be a screen Myntra does not have. A web page cannot lock orientation — `screen.orientation.lock()` is unsupported in Safari on iOS and requires fullscreen on Android — so a phone held sideways shows *"Rotate your device · Myntra is designed for portrait"*. Scoped to phones by pointer, orientation and height: a laptop is landscape by definition and a tablet on its side has room for the frame, so neither is affected. **Corrected 27 Aug**: this row previously read *"Layout holds"*, which implied a landscape layout existed and which the build satisfied while still looking broken |
| **Small device (SE-class)** | Two-line Tier 1 must not push the CTA below the fold |
| **Desktop projection** | Device frame at ≥ 640px; ≥ 44px tap targets for trackpad-at-distance |
| **Text scaled up in iOS settings** | Tier 1 wraps rather than clipping |
| **Rapid back-navigation** | No state corruption; the engine is pure and recomputes |

---

## 10. Content and safety

| Case | Behaviour |
|---|---|
| **Naming a competitor's brand** | Fine — it is the shopper's own garment, in their own order history. Levi's, HRX, Roadster all appear in Myntra's real recommendation copy |
| **Naming a brand not sold on Myntra** | Only reachable via a tagged item. Permitted; the anchor is the shopper's, not a listing |
| **Gendered language** | None. The copy describes garments, never bodies |
| **Anything implying the shopper's size or shape** | Forbidden. That is L2 and a different product |
| **Claims about durability or longevity** | Forbidden without lab data — which Myntra does not have (`problemstatement.md` §12.3) |
| **Health, safety, allergy claims** | Forbidden entirely |
| **`Generated By AI` label** | **Mandatory** on Tier 2, matching Myntra's own treatment (`reference-capture.md` §23) |

---

## 11. Ranked — what breaks the demo versus what breaks the logic

**Fix before showing anyone:**

1. Profile attribution missing → cross-gender comparison (§4.2)
2. Stale sentence after an anchor switch (§5)
3. Non-apparel reaching the engine (§4.3)
4. Any visible error state (§9)
5. Colour swatch without tone words on a projector (§7)
6. Dates computed from `Date.now()` drifting the seeded history (§9)

**Correctness work, not demo-blocking:**

7. Sanity ceiling on absurd deltas (§6.3)
8. Contradictory-axis handling (§6.3)
9. Print and multi-colour exclusion (§7)
10. Memory-horizon tuning (§4.4)

---

## 12. Deliberately out of scope

Named so they do not resurface as gaps.

Localisation and RTL · dark mode · offline persistence across sessions · multi-currency · accessibility beyond contrast, target size and text scaling · real inventory · real reviews · account switching mid-session · anything about fit, size, price or authenticity (`problemstatement.md` §15).

---

## 13. Open

- `MEMORY_HORIZON_MONTHS` — proposed 18, to be confirmed against the seeded history
- Legibility floor and sanity ceiling per axis — set empirically in `evals.md`
- Whether `INVITE_NO_TYPE` appears on first view or only on a return visit, to avoid asking for work before the shopper has shown intent
