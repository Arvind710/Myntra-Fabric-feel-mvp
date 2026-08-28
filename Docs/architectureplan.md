# architectureplan.md — Feels Like

Document 2 of 5. Follows `problemstatement.md`. Precedes `edgecase.md` → `evals.md` → `implementationplan.md`.

Accountable to the eight claims in `problemstatement.md` §18. Every architectural decision below traces to one of them; where it doesn't, it's fidelity work.

---

## 1. What is being built

A **deployed, publicly accessible, fully interactive mock of the Myntra mobile app** containing one new capability, shown to Myntra leadership on their own phones and projected from a deck.

**Not** a product. No backend, no model, no catalogue integration, no persistence beyond the session, no auth, no payments.

---

## 2. Architectural principles

Six rules. Where a later decision looks arbitrary, it is one of these being applied.

| # | Principle | Consequence |
|---|---|---|
| **P1** | **Fidelity is the primary success criterion** | Chrome is not "good enough" work. If the shell reads as off, the room audits the mock instead of reacting to the idea |
| **P2** | **Deterministic under an unrehearsed tap** | Everything is live. No dead routes, no spinners, no network at runtime, no async that can hang mid-demo |
| **P3** | **Computed, never authored** | Comparison sentences are generated from an attribute model. Hardcoded strings cannot survive an executive tapping the product you didn't plan for |
| **P4** | **Abstention is absence** | The render gate is a first-class part of the engine, not an error path. No empty state exists to design |
| **P5** | **One verdict, never a fragment set** | Hard cap of two claims per sentence, three axes in the chart. The architecture must make it *impossible* to ship a fragment pile (`problemstatement.md` §7) |
| **P6** | **The wardrobe is derived, never authored** | Orders → wardrobe → anchors. This is what makes the compounding loop demonstrable rather than claimed |

---

## 3. Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router), TypeScript** | Public URL from the deck, file-based routing for eleven screens, trivial Vercel deploy |
| Styling | **Tailwind CSS** with a Myntra token layer | Token-driven so the palette is corrected in one file when reference capture lands |
| Rendering | **Static, client-interactive** | No server work exists. Every route prerenders; interactivity is client-side |
| State | **React Context + reducer** (`DemoStore`) | Small, synchronous, inspectable. No external state library earns its weight here |
| Data | **Local TypeScript modules** | Type-checked mock data. Errors surface at build, not in the room |
| Fonts | **Figtree** (Regular + Bold) via Google Fonts | Verified from Myntra's own production CSS — see `reference-capture.md` §2 |
| Images | **Local files in `/public`** | Zero runtime network calls. Nothing to fail on conference wifi |
| Deploy | **Vercel** | Preview URL per change, production URL for the deck |

**Explicitly not used:** any database, any API route, any auth provider, any analytics SDK, any animation library beyond CSS transitions, any component library. shadcn/ui is *not* used — it carries its own visual language, and this app has to look like somebody else's.

---

## 4. The three subsystems

```
┌─────────────────────────────────────────────────────────────┐
│ 1. THE SHELL          the Myntra app, faithfully reproduced │
│    11 routes · bottom nav · PDP · checkout · orders         │
├─────────────────────────────────────────────────────────────┤
│ 2. THE STORE          session state, no persistence         │
│    wishlist · bag · orders ──derives──▶ wardrobe            │
├─────────────────────────────────────────────────────────────┤
│ 3. THE ENGINE         the feature itself                    │
│    eligibility ▸ anchor ▸ deltas ▸ verdict ▸ gate ▸ render  │
└─────────────────────────────────────────────────────────────┘
```

The shell must be indistinguishable from Myntra. The engine must be indistinguishable from something Myntra would ship. The store exists so the loop closes.

---

## 4b. The PDP is a widget list

Verified from Myntra's own PDP payload (`reference-capture.md` §4). The product page is not a hand-laid template — it is an ordered list of server-driven widgets:

```
PDP_NATIVE_TOOLBAR ▸ ADD_BUTTONS ▸ IMAGE_SWIPE ▸ PDP_PRODUCT_INFO ▸ ADD_BUTTONS
▸ CONTENT_GROUPS ▸ [ FABRIC_AND_FEEL ] ▸ BRAND_QUALITY_INFO ▸ PRODUCT_RACK
▸ REVIEWS_QNA ▸ CROSS_LINKS ▸ MORE_INFO
```

**The prototype mirrors this structure**, because it makes the deployment claim visible in the artefact's own shape: shipping this at Myntra means **adding one widget to an existing list**. Not a redesign, not a new surface.

- Tier 1's comparison line lives inside `PDP_PRODUCT_INFO`, where size selection already is
- Tier 2 slots in as a new widget between `CONTENT_GROUPS` and `BRAND_QUALITY_INFO`

---

## 5. Routes

| Route | Screen | Notes |
|---|---|---|
| `/` | Home | Mixed feed, banner carousel, category strip, product grid |
| `/c/[slug]` | Category listing | Product grid, filter and sort bar |
| `/search` | Search | Live search across the mock catalogue |
| `/p/[productId]` | **PDP** | The feature lives here |
| `/wishlist` | Wishlist | Saved items, each carrying a comparison line |
| `/bag` | Bag | |
| `/checkout/address` | Address | Prefilled, editable, mock |
| `/checkout/payment` | Payment | Mock methods, no processing |
| `/order/[orderId]` | Order placed | Confirmation |
| `/profile` | Profile | Entry to orders |
| `/profile/orders` | **Orders — the wardrobe** | Where the reference set becomes visible |

**Navigation model, verified from the app (`reference-capture.md` §11–12):** the bottom bar has **four** tabs — `Home · fwd (Under ₹999) · LUXE (Luxury) · Bag`. **Wishlist and Profile are top-bar icons, not tabs.** An earlier five-tab assumption was wrong. `fwd` and `LUXE` render in the tab bar; per §18 they are not built out, so they must not be tappable.

Home terminates in a sticky filter bar and an infinite product grid (`reference-capture.md` §13), so **one grid component serves home, listing and search** — the boundary between them is softer in this app than a route table suggests.

**Rule from P2: every tappable element resolves.** Anything not built as a full screen must not render as tappable. There is no such thing as an inert-but-clickable control in this build.

---

## 6. Data model

### 6.1 Fabric attributes

The vocabulary the whole engine speaks. Six axes, each with a unit, a direction and a natural-language pair.

```ts
type AxisId =
  | 'weight'      // GSM              heavier  ↔ lighter
  | 'thickness'   // mm               thicker  ↔ thinner
  | 'stretch'     // % recovery-adj   stretchier ↔ more rigid
  | 'opacity'     // 0–100            more opaque ↔ more sheer
  | 'structure'   // bending index    stiffer  ↔ softer / more fluid
  | 'surface'     // ordinal          textured ↔ smooth

type Confidence = 'high' | 'medium' | 'low' | 'none'

type Provenance = 'catalogue' | 'predicted' | 'review-inferred'

interface AxisValue {
  value: number              // normalised to the axis unit
  confidence: Confidence
  provenance: Provenance     // surfaced in Tier 2 — §11.5 of problemstatement
}

interface FabricProfile {
  axes: Partial<Record<AxisId, AxisValue>>
  composition: string        // "98% cotton, 2% elastane"
  construction: ConstructionBand   // see 6.2
  colour: ColourProfile
}
```

**Why these six.** They are the dimensions a shopper can *feel*, expressed as differences rather than specifications. Nothing here is a lab measurement claim (`problemstatement.md` §12.2) — every value is a prediction about experience.

### 6.2 Construction, without lab data

Construction was 3 of 10 inside L1, so it must be covered. It cannot be covered with SPI numbers Myntra does not hold.

```ts
type ConstructionBand = 'standard' | 'reinforced' | 'light'
```

Expressed only relationally and only when confidence is high: *"sturdier seams than your Levi's."* Never a number, never a badge.

### 6.3 Colour

```ts
interface ColourProfile {
  hex: string
  lab: [number, number, number]   // perceptual comparison happens in LAB, not RGB
  toneWords: string[]             // "cooler", "deeper", "more indigo"
}
```

LAB rather than hex arithmetic, because "20% darker" computed in RGB does not match what the eye reports.

### 6.4 Product and wardrobe

```ts
interface Product {
  id: string
  brand: string
  name: string
  category: CategoryId
  garmentType: GarmentType     // hard filter for anchor selection
  price: number
  mrp: number
  discountPct: number
  rating: { value: number; count: number }
  sizes: Size[]
  images: string[]
  fabric: FabricProfile
  demoRole?: 'hero' | 'abstention' | 'colour-critical'
}

interface Order {
  id: string
  productId: string
  size: Size
  orderedAt: string            // ISO
  status: OrderStatus
  purchasedFor: ProfileId    // Myntra's "Who is this purchased for?" — §18 of reference-capture
  reviewed: boolean          // the review strip is a real per-order state
  repeatPurchase: boolean
}

// Verbatim from the live app (reference-capture.md §17)
type OrderStatus =
  | 'delivered'              // ✅ anchor eligible
  | 'delivered-replacement'  // ✅ anchor eligible
  | 'cancelled'              // ❌
  | 'refund-credited'        // ❌ a return
  | 'in-transit'             // ❌
```

**The wardrobe is a selector, not a table** (P6):

```ts
const wardrobe = orders.filter(
  o => ELIGIBLE_STATUSES.has(o.status) && o.purchasedFor === activeProfileId
)
```

The status vocabulary is Myntra's own, not ours — `Delivered`, `Delivered (Replacement)`, `Cancelled`, `Refund Credited` are the literal labels the app renders (`reference-capture.md` §17). **The exclusion rule in `context.md` §3 requires no new data.**

Returns, cancellations and in-transit orders fall out by construction. There is no code path that could accidentally offer a returned garment as a positive anchor — the exclusion in `context.md` §3 is enforced by the type of the data, not by a check someone might forget.

---

## 7. The engine

Six stages. Each can terminate the pipeline, and termination means **nothing renders** (P4).

```
  ┌────────────────────────────────────────────────────────┐
  │ 1. ELIGIBILITY   does the viewed item have a profile?  │──▶ ✕ no render
  │ 2. ANCHOR        pick the reference garment             │──▶ ✕ no render
  │ 3. DELTAS        compute per-axis difference            │
  │ 4. VERDICT       rank, cap at two, generate sentence    │
  │ 5. GATE          confidence and legibility thresholds   │──▶ ✕ no render
  │ 6. RENDER        Tier 1 line · Tier 2 evidence          │
  └────────────────────────────────────────────────────────┘
```

### 7.1 Eligibility

Requires: a `FabricProfile` with **at least two axes** at confidence ≥ `medium`. One axis is a fragment, not a verdict (P5).

### 7.2 Anchor selection

Implements `context.md` §3 exactly.

```ts
function selectAnchor(viewed: Product, wardrobe: Order[]): Anchor | null {
  const eligible = wardrobe
    // 0. attributed to the shopper — Myntra's own "Who is this purchased for?"
    .filter(o => o.purchasedFor === activeProfileId)
    // 1. hard filter — same garment type
    .filter(o => sameGarmentType(product(o).garmentType, viewed.garmentType))
    // 2. exclusions are already structural (§6.4), plus decay
    .filter(o => monthsSince(o.orderedAt) <= MEMORY_HORIZON_MONTHS)
    // 3. rank by memory strength
    .sort(byMemoryStrength)          // recency · repeat · reviewed
  if (!eligible.length) return null   // ▶ no render
  // 4. among the strongest-remembered, the most attribute-similar
  return mostSimilar(eligible.slice(0, MEMORY_POOL), viewed)
}
```

**Cross-type is permitted on transferable axes only.** Weight and thickness transfer between related types (hoodie ↔ sweatshirt). Stretch, structure and construction do not. A jeans-to-t-shirt weight comparison is arithmetically valid and experientially meaningless, so the type filter runs before anything else.

**The profile clause is not optional.** Every delivered order in the real app carries *"Who is this purchased for?"* with named profiles (`reference-capture.md` §18). Without this filter the engine could compare a man's jeans against a kurta bought for his mother — the most embarrassing failure this feature could produce in a leadership demo. Myntra already holds this attribution, so it costs nothing.

**`MEMORY_HORIZON_MONTHS`** exists because tactile memory decays. A garment bought two years ago is a weak referent, and a weak referent breaks the mechanism the whole feature rests on (`problemstatement.md` §11.3).

**Switching.** The picker offers every eligible garment ranked identically, so the shopper sees the wardrobe and leadership sees the moat. **Use the app's existing control**: the `Harshita ⌄` profile switcher in the size-recommendation sheet header is the native pattern for exactly this (`reference-capture.md` §23).

### 7.3 Deltas

Continuous axes yield a signed percentage against the anchor. Ordinal axes yield signed steps. Colour is computed as ΔE in LAB with a tone-word lookup.

Each delta carries forward the **minimum** confidence of the two values it was computed from — a high-confidence viewed item compared against a low-confidence anchor produces a low-confidence delta. Confidence never launders itself.

### 7.4 Verdict — the sentence

**The hard cap is two claims.** This is P5 made structural, and it is the single most important constraint in the engine.

Ranking within an axis set:

```
score = |normalisedDelta| × axisSalience[garmentType] × confidenceWeight
```

`axisSalience` is per garment type: weight and stretch dominate for denim; opacity and structure for knitwear; structure and surface for shirting. It encodes what a shopper in that category actually wonders about.

Three verdict shapes:

| Shape | Condition | Form |
|---|---|---|
| **Contrast** | ≥1 delta above the legibility floor | *"20% lighter than the Levi's 501 you bought in March, with twice the stretch."* |
| **Near-identical** | all deltas below the floor | *"Almost exactly like the Levi's 501 you wear all the time."* |
| **Directional warning** | a delta crosses a category-specific concern threshold | *"Noticeably thinner and more see-through than the tee you bought in June."* |

**Near-identical is a success state, not a fallback.** `context.md` §3 — it is one of the strongest purchase signals the feature can produce, and the copy must sound like an answer rather than an apology.

**Number handling.** Percentages round to the nearest 5. Ratios below 2.5× render as words ("twice the stretch"). Anything that would read as spurious precision is banned — "18.7% lighter" is a specification claim, and specification claims are what §12 says we are avoiding.

### 7.5 The gate

Renders only if **all** hold:

1. An anchor exists
2. ≥ 2 axes at confidence ≥ `medium`
3. The verdict resolves to one of the three shapes
4. No axis in the sentence carries `low` confidence

Otherwise the block does not render its verdict.

**Settled 27 Aug — see `context.md` §2.2.** *Invite when the missing piece is the shopper's to supply; stay silent when it is Myntra's.* Background: The premise behind `context.md` §2.2 ("abstain by rendering nothing, exactly as the size recommendation behaves") turned out to be false: Myntra's size recommendation **does not go silent**. With no history it degrades to an invitation — *"Not sure what size to buy? · Try Size Finder"* — and carries a standing prompt, *"Tag past purchases & get right size recommendations."*

The resolution is the third option: invite only where actionable. Full truth table in `edgecase.md` §3.

Either way the deliberate no-verdict product isn't special-cased — it simply fails condition 2.

---

## 8. Rendering

### 8.1 Tier 1 — the comparison line

**Below the size chips** — the exact slot Myntra's size *verdict* occupies, verified in `reference-capture.md` §22: the invitation sits above the chips (State A), the verdict below them (State B, `We Suggest Size XS`), and what we render is a verdict. This line read *between `Select Size` and the chips* until P7; it had drifted from `context.md` §2.1, which the build has always followed. It mirrors that card's anatomy:

```
┌──────────────────────────────────────────────────────┐
│ Lighter than your Levi's 501   [ ✦ Why this feel? ]  │
│  ^indigo bold, the verdict       ^lavender pill       │
└──────────────────────────────────────────────────────┘
Compared with your Levi's 501, bought March            ← grey sub-line
```

- **Violet, never pink.** Myntra reserves indigo/lavender for AI-derived personalisation; pink is commerce. A pink card would read as a promotion (`reference-capture.md` §22)
- Does **not** require a size selection — fabric doesn't vary by size
- One sentence, maximum two claims
- The grey sub-line names the anchor, paralleling *"Tag past purchases & get right size recommendations"*
- The `Why this feel?` pill opens Tier 2

### 8.2 Tier 2 — the explainer sheet

**Changed after the PDP capture.** This was specified as a `FABRIC & FEEL` accordion in `CONTENT_GROUPS`. The app's actual pattern for explaining a personalised recommendation is a **bottom sheet** launched from the inline card (`reference-capture.md` §23), and the brief was to mimic how size recommendations work — so Tier 2 mirrors that sheet exactly:

```
┌──────────────────────────────────────────────────────┐
│ [Lighter & stretchier] than your Levi's   Aryaan ⌄   │
│                                                       │
│ Based on the Levi's 501 you bought in March and kept, │
│ this denim is about 20% lighter with roughly twice    │
│ the stretch. Closer to your everyday jeans than your  │
│ rigid pairs.                                          │
│                                                       │
│ ┌─ diverging bars, zero at your Levi's ─────────────┐ │
│ │  lighter ◀──███──┼─────────▶ heavier              │ │
│ │  rigid   ◀───────┼──██████─▶ stretchier           │ │
│ └───────────────────────────────────────────────────┘ │
│                                                       │
│ 🔷 Weight      predicted from composition and weave   │
│ 🔷 Stretch     3% elastane vs 1% in your Levi's       │
│ 🔷 Colour      a touch deeper and cooler              │
│                                                       │
│ ✦ Generated By AI                                     │
│ ──────────────────────────────────────────────────    │
│ Do you find this helpful?   [Yes]  [No]               │
│ [            Okay, Got it            ]  ← pink        │
└──────────────────────────────────────────────────────┘
```

Every element above is copied from the size-recommendation sheet: the filled pill opening the sentence, the profile switcher top-right, the prose paragraph, the evidence rows with violet icon tiles, the `Generated By AI` label, the helpfulness question, the full-width pink dismiss.

**What we add inside that frame** is the diverging bar chart — zero at the garment you own, maximum three rows, never normalised, never a radar (`context.md` §2.1). And the colour swatch pair where colour is live.

**On the helpfulness question:** keep it. It is their pattern, and its presence is a deck point — it measures *perceived diagnosticity*, the exact thing `problemstatement.md` §11.4 identifies as the field's twenty-year error (`reference-capture.md` §23).

**Diverging bars, zero at the anchor:**

```
                    your Levi's 501
                          │
        lighter  ◀────────┼────────▶  heavier
                  ███████ │
                          │
        rigid    ◀────────┼────────▶  stretchier
                          │ ██████████████
                          │
                    ← softer  │  stiffer →
                          │ ███
```

- Maximum three rows (P5)
- Zero is the garment you own, labelled by name
- **Never** a normalised 0–100 scale; **never** a radar chart (`context.md` §2.1)
- Each row carries provenance — catalogue, predicted, or inferred from reviews — satisfying "verifiable in place" (`problemstatement.md` §11.5)
- The colour swatch renders here when colour is a live axis: split block, both hexes, tone words

### 8.3 Wishlist card variant

One line, no chart, no switcher. It exists to carry the unresolved doubt forward (`problemstatement.md` §3), not to re-litigate the decision in a list.

**Placement, from the captured card anatomy** (`reference-capture.md` §15): directly beneath the price row and above the `Delivery on …` line. That is the only horizontal band in the wishlist card not already carrying commerce information.

### 8.4 What never renders

No badges. No gauges. No scores. No progress bars. No percentages presented as product specifications. No "verified" language. These are the rejected constructions from `context.md` §9, and they should be absent from the component library entirely so they cannot be reached for under time pressure.

---

## 9. State

```ts
interface DemoState {
  wishlist: ProductId[]
  bag: BagLine[]
  orders: Order[]          // seeded history + anything bought in-session
  anchorOverrides: Record<ProductId, OrderId>   // per-product manual anchor choice
}
```

**Session-scoped, resets on load.** Deliberate: an executive opening the link must never inherit the previous person's bag. It also means the demo is self-healing — a refresh restores the rehearsed state.

**The loop closes inside the session:** buy → order appended → `wardrobe` selector picks it up → it becomes available as an anchor on other products. Today's purchase is tomorrow's reference garment, demonstrated live rather than asserted (P6).

---

## 10. The catalogue

8–12 products. Each carries a demo role as well as a listing.

| Role | Proves |
|---|---|
| Denim — hero | weight + stretch. The narrative path |
| Knit tee | opacity + drape |
| Hoodie / sweatshirt | thickness + warmth |
| Shirt | structure + surface |
| Colour-critical item | the split swatch |
| **Abstention item** | the block's absence — tap it and say so |
| Remainder | breadth, all fully working |

Seeded orders: a realistic Indian shopper history — brands Myntra carries, plausible dates and price points — including **one returned item**, visible in Orders and structurally absent from the anchor list.

---

## 11. Fidelity layer

### 11.1 Tokens

Single source of truth, corrected in one place when reference capture lands.

```
--myntra-pink       #FF3E6C      primary CTA, links, active states
--text-primary      #3E4152      most-used text colour on the page
--text-heading      #282C3F
--text-secondary    #535766
--text-muted        #94969F
--border            #EAEAEC
--surface           #FFFFFF
--background        #F5F5F6
--background-alt    #F6F7F8
--success           #03A685
--accent-orange     #F06023
--accent-amber      #FF912E
--disabled          #D4D5D8
--discount-grid     #F06023      orange — home grid, carousels
--discount-wishlist #03A685      green  — wishlist only
```

**Discount colour is surface-dependent in the real app** (`reference-capture.md` §16): orange on the home grid, green in the wishlist. Reproduce the inconsistency rather than correcting it.

**Verified**, not reconstructed — extracted from Myntra's production mobile bundle on 27 Aug 2026. Full table with usage frequencies, the grey ramp and overlay values in `reference-capture.md` §3.

### 11.2 Component inventory

Shell: two-row sticky top bar (address pill · MynCash pill · search with rotating placeholder, mic, camera · bell · wishlist · profile) · four-tab bottom bar · gender tab strip · category circles · banner carousel · **product card in two variants — overlay and grid** (`reference-capture.md` §14) · rating pill · `Add` / `Added` button · status ribbons (`In your cart`, `In your wishlist`) · price block · price-drop line · sticky filter bar · size chip · bottom sheet · toast · accordion section · quantity stepper · order status header · address card · payment row.

Feature: comparison line · anchor switcher sheet · `FABRIC & FEEL` section · diverging bar row · colour swatch pair · provenance line · wishlist comparison line.

### 11.3 Reference sourcing

Play Store and App Store listing screenshots · real-app flow libraries · m.myntra.com · walkthrough video frame grabs.

**Never** Dribbble or Behance "Myntra redesign" concepts (`context.md` §7).

### 11.4 Product imagery

Myntra's own catalogue images, per decision of 27 Aug. Downloaded to `/public` at build time — never hotlinked, so nothing depends on the network in the room.

---

## 12. Desktop framing

| Viewport | Presentation |
|---|---|
| < 640px | Full-bleed. The app |
| ≥ 640px | 390×844 device frame, centred, soft shadow, neutral ground |

Tap targets stay ≥ 44px so trackpad-at-distance clicking works.

**The QR beside the frame — built at P7.** Not for the room mid-presentation,
which is what this section originally imagined: a code big enough to scan from a
seat is big enough to pull the room's eyes off the phone being driven. It is for
the reader nobody is standing next to — the link travels in a deck and somebody
opens it on a 27-inch monitor, which is a phone app being judged in the wrong
medium. So it is **closed by default and labelled *Open on your phone***, one
click from a 148px code, top-right of the ground, and absent below 640px.

---

## 13. Demo reliability

Non-negotiable under P2.

- **No runtime network.** Fonts, images and data all local or build-time
- **No async in the critical path.** The engine is synchronous and pure
- **No spinners or skeletons.** Nothing may appear to hang
- **No dead routes.** Every tappable control resolves to a real screen
- **Refresh restores the rehearsed state**
- **Errors fail silent.** An engine exception renders no block — never a broken card. `ErrorBoundary` around the feature, styled as absence

Last one is worth stating plainly: a visible error in front of leadership is worse than the feature not appearing at all, and P4 already gives us a graceful shape for "nothing here."

---

## 14. Developer overlay

Hidden behind a URL flag (`?debug=1`), never reachable by tapping.

Shows per-PDP: the anchor chosen and why, every axis with delta and confidence, which axes made the sentence, and the gate's pass or fail reason.

**This is the instrument `evals.md` will measure against.** It exists so the comparison logic can be inspected across the whole catalogue without reading source, and it should be built early rather than retrofitted.

---

## 15. Structure

```
app/
  page.tsx                    home
  c/[slug]/page.tsx           listing
  search/page.tsx
  p/[productId]/page.tsx      PDP
  wishlist/page.tsx
  bag/page.tsx
  checkout/address/page.tsx
  checkout/payment/page.tsx
  order/[orderId]/page.tsx
  profile/page.tsx
  profile/orders/page.tsx
components/
  shell/                      Myntra chrome
  feature/                    the engine's UI
  primitives/
lib/
  engine/
    eligibility.ts
    anchor.ts
    deltas.ts
    verdict.ts
    gate.ts
    index.ts
  store/
data/
  products.ts
  orders.ts
  user.ts
public/images/
```

`lib/engine` is pure, has no React import, and is unit-testable in isolation — which is what makes `evals.md` possible at all.

---

## 16. Deployment — continuous

**Changed 27 Aug: ship from the first commit, not at the end.** Push to GitHub and deploy on every meaningful change, so there is always a live URL and the demo is never a big-bang integration on the last day.

```
local commit ──▶ git push ──▶ GitHub ──▶ Vercel build ──▶ URL
                                          ├─ main    → production (the deck link)
                                          └─ branch  → preview  (throwaway)
```

**Practice**

- `main` is always demo-able. Never push a broken `main` — if it doesn't run, it doesn't merge
- Vercel's GitHub integration builds on push; no manual `vercel deploy` in the loop
- Feature work on branches, each getting its own preview URL for review
- The production URL is **stable from day one** and goes into the deck once. It never changes
- Static prerender for all eleven routes; no environment variables, because there is nothing to configure. **Twelve since 28 Aug**, and two of them now read the URL on the server — `/search?q=` and `/checkout/payment?buy=now` — so those two render per request rather than at build time

**Guards**

- `robots.txt` disallow + `noindex` — a public URL circulating before the presentation serves nobody
- **The repository is private.** `architectureplan.md` §11.4 uses Myntra's own catalogue imagery on the reasoning that this is an internal pitch of a Myntra feature to Myntra. A public GitHub repo would be redistribution well beyond that, and would undercut the justification. Private repo, private by default, no exceptions
- Vercel Deployment Protection stays available if the URL needs locking down before the presentation
- Tag a release at each demo-ready state, so there is always a known-good commit to roll back to if a late change breaks something

**Toolchain confirmed present:** Node v24, `gh` authenticated as `Arvind710`, Vercel CLI installed.

---

## 17. Accessibility

Not a compliance exercise; a projection-legibility one. Contrast against Myntra's palette on a projector, ≥ 44px targets, semantic headings, real alt text, focus states for keyboard-driven demoing, and **no meaning carried by colour alone** — the diverging bars are labelled in words as well as direction, which also matters for the colour-blind-safe requirement in the deck brief.

---

## 18. Deliberately not built

Auth · real payments · reviews and ratings detail pages · size chart contents · returns and exchange flows · notifications · Studio, Live and other tabs beyond the five in scope · any persistence · any analytics · any admin surface.

Where one of these is reachable in the real app, the control is rendered but non-tappable, per §5.

---

## 19. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Palette or typography subtly wrong | Fidelity is the primary criterion — this is the highest-severity risk in the build | Token layer, corrected in one file. Reference capture before any UI work |
| Scope: eleven screens against the deadline | Real | Spine first — home → PDP → feature → bag → checkout. Breadth after |
| An unrehearsed tap finds a gap | Credibility, live, in the room | §5 rule; a route-coverage check in `evals.md` |
| Engine produces an awkward sentence | Feature reads as gimmicky | Overlay (§14) plus full-catalogue sentence review in `evals.md` |
| Product image rights | Low for an internal pitch, non-zero | Decided; `robots.txt` disallow; not distributed beyond the presentation |
| Colour rendering on an unknown projector | The colour axis is the most projector-sensitive thing here | Never rely on swatch alone — tone words always accompany it |

---

## 20. Open

- **Reference capture must happen before UI work begins.** Tokens, bottom-nav composition, PDP section order and the size-recommendation slot's exact treatment are all provisional until then
- ~~Whether listing filters and sort are functional or visual-only~~ — **settled at P5.** Sort is functional (Myntra's own six options, in a bottom sheet); the filter chips beside it are marks. Sorting a catalogue of fifteen produces real orderings; filtering one empties the grid, and §5's rule then leaves nothing to render
- Final axis-salience weights per garment type (§7.4)
- `MEMORY_HORIZON_MONTHS` value (§7.2)
- ~~Whether the QR-beside-the-frame idea (§12) is wanted~~ — **settled at P7.** Built, but as a handoff for a solo desktop reader rather than as a room-scanning device; see §12
