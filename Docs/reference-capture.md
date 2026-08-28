# reference-capture.md — verified Myntra UI facts

Captured 27 Aug 2026 directly from Myntra's own production systems. Everything here is **observed, not reconstructed**. Supersedes the provisional values in `architectureplan.md` §11.1.

Method: `curl` against `www.myntra.com` with an iPhone user-agent, then extraction from the returned markup, stylesheet and embedded page payload.

---

## 1. The finding that matters most

**Myntra's mobile web is React Native Web.** The stylesheet bundle is named:

```
https://constant.myntassets.com/pwa/assets/css/m-rnw-app.<hash>.css
                                            ^^^^^
                                    mobile-react-native-web
```

The consumer app and the mobile site are built from the same React Native component family. **Mobile web is not an approximation of the app — it is a sibling build of it.**

This is the answer to "is there a credible source." It is better than any screenshot library, because it yields *computed values* rather than pixels somebody eyeballed: exact hexes, exact font names, exact section ordering, exact copy.

---

## 2. Typography — my earlier assumption was wrong

```
font-family: Figtree-Bold
font-family: Figtree-Regular
font-family: Figtree-Regular, -apple-system, BlinkMacSystemFont, ...
```

**Figtree**, not Assistant. Two weights in active use — Regular and Bold.

Figtree is available on Google Fonts, which the artefact can load. Fallback stack copied verbatim from Myntra's own declaration.

---

## 3. Palette — verified, with usage frequency

Extracted from the rendered mobile homepage. Frequency is a rough proxy for how load-bearing each colour is.

| Hex | Uses | Role |
|---|---|---|
| `#3e4152` | 19 | **Primary text** — the most-used colour on the page |
| `#0b021c` | 12 | Near-black, deep surfaces |
| `#282c3f` | 10 | Headings / strong text |
| `#ff3e6c` | 7 | **Primary pink** |
| `#94969f` | 7 | Muted text |
| `#f5f5f6` | 6 | Page background |
| `#03a685` | 6 | Success green |
| `#ff3f6c` | 5 | Pink, second variant — **both are in use** |
| `#f06023` | 5 | Orange accent |
| `#ffffff` | 4 | Surface |
| `#ff912e` | 4 | Amber accent |
| `#f6f7f8` | 4 | Alt background |
| `#535766` | 4 | Secondary text |
| `#eaeaec` | 3 | Borders and rules |
| `#9fa0a9` `#696b79` `#7e818c` | 2–3 each | Grey ramp |
| `#d4d5d8` | 1–2 | Disabled / inactive |

**Note the two pinks.** `#ff3e6c` and `#ff3f6c` both appear in production — a one-digit difference, almost certainly legacy drift. Use `#ff3e6c` as primary since it is the more frequent, and treat the pair as evidence that nobody will fault a single token.

Overlays in use: `rgba(0,0,0,.5)`, `rgba(0,0,0,.4)`, `rgba(40,44,63,.8)`, `rgba(40,44,63,.18)`, `rgba(148,150,159,.3)`.

Confirmed in the CSS bundle independently: `#282c3f`, `#ff3f6c`, `#d4d5d8`.

---

## 4. The PDP is server-driven — and this is a gift

The product page is not a hand-laid template. It is an **ordered list of widgets** delivered in the page payload:

```
 1. PDP_NATIVE_TOOLBAR
 2. ADD_BUTTONS
 3. IMAGE_SWIPE
 4. PDP_PRODUCT_INFO
 5. ADD_BUTTONS
 6. CONTENT_GROUPS
 7. BRAND_QUALITY_INFO
 8. PRODUCT_RACK
 9. REVIEWS_QNA
10. CROSS_LINKS
11. MORE_INFO
```

**Architectural consequence, and it is a strong one for the pitch:** shipping this feature at Myntra means **adding one widget to an existing widget list.** Not a redesign, not a new surface, not a platform change. The prototype should mirror this structure so the claim is visible in the artefact's own shape — `FABRIC_AND_FEEL` slots in as widget 6.5, between `CONTENT_GROUPS` and `BRAND_QUALITY_INFO`.

Tier 1's comparison line belongs inside `PDP_PRODUCT_INFO`, where size selection lives.

---

## 5. `CONTENT_GROUPS` — the real accordion sections

Three, in this order:

1. **Product Details**
2. **Size & Fit**
3. **Material & Care**

`architectureplan.md` §8.2 assumed `SIZE & FIT` and `PRODUCT DETAILS`. Correct, but incomplete — **Material & Care** is the third, and it is the section the feature is really adjacent to.

---

## 6. What Myntra actually holds per SKU — the evidence exhibit

Verbatim from the payload for Levi's 724 (style ID 18903196), a ₹3,899 pair of women's jeans:

> **Product Details**
> Medium shade, heavy fade blue jeans · Straight fit, mid-rise · Clean look · **Stretchable** · 5 pockets · Length: regular
>
> **Size & Fit**
> Fit: Straight Fit · **Stretchable** · The model (height 5'8) is wearing a size 28
>
> **Material & Care**
> **49% cotton, 31% viscose, 19% polyester and 1% elastane** · Machine-wash

**This single record is the strongest exhibit in the whole project.** Put it on a slide.

- The *only* tactile signal on a ₹3,899 garment is the word **"Stretchable"** — a binary, stated twice
- Composition gives **fibre, not hand**. 49/31/19/1 tells a shopper nothing about how it feels, drapes, weighs or wears. This is `problemstatement.md` §7's fragment mechanism, captured in Myntra's own data
- No weight. No opacity. No structure. No thickness. Nothing comparative
- Note also that a jeans listing carries **1% elastane and 31% viscose** — a shopper's mental model of "denim" does not survive contact with this, and they have no way to find that out before it arrives

**Attribute-model consequence:** the axes in `architectureplan.md` §6.1 cannot be read off the catalogue. They must be *predicted* — which is exactly the claim in `problemstatement.md` §12.3, now verified against the live catalogue rather than assumed. `provenance: 'predicted'` will be the dominant value, and the artefact should say so honestly in Tier 2.

---

## 7. URL and asset patterns

```
Listing   https://www.myntra.com/<gender>-<category>          e.g. /men-jeans
PDP       https://www.myntra.com/<cat>/<brand>/<slug>/<styleId>/buy
Images    https://assets.myntassets.com/h_<H>,q_<Q>,w_<W>/v1/assets/images/<styleId>/...
```

The image CDN takes inline transform parameters, so catalogue imagery can be pulled at whatever dimensions the prototype needs and stored locally (`architectureplan.md` §11.4).

---

## 8. What this still does not give

Mobile web is a sibling of the app, not the app. Outstanding and only obtainable from a device:

- **Bottom tab bar** — count, labels, icons
- **Home feed** — app-specific merchandising modules
- **Profile → Orders** — the wardrobe screen
- **The size-recommendation treatment** — whether the app renders it differently from web, since Tier 1 must occupy that exact slot

Also noted from secondary sources and worth verifying on-device: the app surfaces **Shop with Maya**, **My Stylist** and **Myntra Minis** as personalised entry points.

Four screenshots close all of this.

---

## 9. Corrections applied to `architectureplan.md`

| Was | Now |
|---|---|
| Font: Assistant | **Figtree** |
| Palette: provisional | **Verified**, §3 above |
| Sections: Size & Fit, Product Details | **+ Material & Care** |
| PDP: hand-laid template | **Widget list**, §4 above |
| Attribute provenance: mixed | **Predicted dominates** — verified against catalogue |

---

## 10. Sources

- `https://www.myntra.com/` — rendered mobile markup
- `https://constant.myntassets.com/pwa/assets/css/m-rnw-app.d20ce230309b0c633f67.css`
- `https://www.myntra.com/men-jeans` — listing payload
- `https://www.myntra.com/jeans/levis/levis-women-blue-724-straight-fit-heavy-fade-stretchable-jeans/18903196/buy` — PDP payload
- [Applique UI](https://github.com/myntra/applique-ui) — Myntra's open-source design system. **Not applicable**: it powers internal Supply Chain Management tooling, not the consumer app. Different visual language; do not use it as a token source

---
---

# Part 2 — App capture

20 screenshots from the live iOS app, **version 4.2608.20**, captured 27 Aug 2026. Device 1206×2622 (iPhone Pro class). This is the app itself, not the sibling web build — everything below supersedes Part 1 where they differ.

---

## 11. Bottom navigation — four tabs, not five

```
┌──────────┬──────────────┬──────────────┬──────────┐
│    M     │     fwd      │     LUXE     │   Bag ⁶  │
│   Home   │  Under ₹999  │    Luxury    │          │
└──────────┴──────────────┴──────────────┴──────────┘
```

Active tab: pink wordmark, pink label, pink top-edge rule, pale pink fill.

**Wishlist and Profile are NOT in the bottom bar.** They are icons in the persistent top bar. `architectureplan.md` assumed a five-tab shell including both — wrong, and it changes the navigation model: the wardrobe and the wishlist are both reached from the header, never from the tab bar.

Bag carries a count badge (pink circle, white numeral).

---

## 12. The persistent top bar

Two rows, sticky across every scroll position on home:

```
📍 Deliver to <Name>  - <address, truncated…>  ⌄              [₹0 💵]
┌──────────────────────────────────────────┐
│ M  "Jeans"                      🎤  📷   │   🔔²   ♡   ◎
└──────────────────────────────────────────┘
```

- Address pill with chevron, left. MynCash balance pill, right
- Search field: Myntra M mark, **rotating placeholder in quotes** — observed cycling "Jeans" → "Tops" → "Dresses" → "Shirts" → "Joggers" → "Pants" → "Shoes" → "Midi Skirt" — then mic and camera icons
- Bell with pink count badge · heart (Wishlist) · avatar (Profile)

Below it on home only: `ALL · MEN · WOMEN · KIDS` with a pink underline on the active tab and a grid icon at the right.

---

## 13. Home feed — module inventory, in order

Long and heavily modular. Observed sequence:

1. Category circles — Fashion · Beauty · Home · Footwear · Accessories · Value
2. Banner carousel (13 dots)
3. Credit-card offer strip
4. **Continue Browsing These Brands** — brand cards, image + brand + category
5. **Top Stories Of The Week** / *In the spotlight*
6. **Featured Brands** `AD`
7. **Sponsored Products** `AD` — overlay-style product cards
8. **Most-Loved Right Now**
9. **The Brand Gallery** / *Great Style, Great Deals* — 2×2 brand-pair tiles
10. **Brands To Browse** `AD`
11. **On Trend This Week** / *Powered by TRENDNXT*
12. Editorial carousel — `WORKWEAR STRIPES` / *Shop The Trend ›*
13. **The Rakhi Shop** — festival module with M-Now tiles
14. Watches ad strip → brand tiles
15. **Beauty & Personal Care**
16. **Myntra Recommends** — chips: `Buy It Again` · `Styles You've Viewed` · `Similar Styles`; cards carry *"Bought by 1k+ In Last Month"*
17. **Explore The Myntra Universe** — Global Collections · Luxury Indulgence · Myntra Originals · India's Finest Brands
18. **Myntra Universe** — House of Brands · International · LUXE · Rising Stars
19. **AUTUMN WINTER'26** hero — *Refresh Your Wardrobe ›*
20. **Discover Our Stores**
21. **Shop By Category** — 3-column labelled grid
22. Quick-action tiles — `FOR YOU` · `MIN 60% OFF` · `WHAT'S NEW` · `DEAL OF THE DAY` · `EXPRESS DELIVERY`
23. **Sticky filter bar** — `Gender ⌄` `Categories ⌄` `⚙ Sort` `Under ₹199`
24. Infinite 2-column product grid

**Note 23–24:** home *terminates in a listing*. The filter bar sticks and an endless grid follows. There is no hard boundary between "home" and "listing" — which simplifies the prototype's scope, since one grid component serves both.

**`Buy It Again` already exists** as a Myntra Recommends chip. Purchase-history-driven merchandising is established precedent in this app — useful when arguing the feature isn't a foreign concept.

---

## 14. Product cards — two variants

**Overlay** (used in carousels): full-bleed image, dark gradient at the bottom, rating chip top of the stack, brand in white bold, category in grey, then struck MRP · price · `(43% OFF)` in **orange**. Heart outline at right.

**Grid** (used in the home grid and listings):

```
┌────────────────────────┐
│ [In your cart]      ♥  │  ← ribbon (purple→pink), filled pink heart if saved
│                        │
│        image           │
│                        │
│ (4.4 ★ 3.2k)  [ ✓ Added]│  ← rating pill left; Add/Added button right
├────────────────────────┤
│ U.S. Polo Assn.        │  brand — bold, dark
│ Pure Cotton Casual Shirt│  name — grey, truncated
│ ₹2,199  ₹1,429  35% OFF │  struck · price bold · orange
│ ↓ Price Drop: 44        │  green, optional
└────────────────────────┘
```

- Rating pill: white, dark numeral, **green** star, count after a divider
- `Add` button: pink outline, pink label, bag glyph. Becomes `✓ Added`
- Ribbons observed: `In your cart`, `In your wishlist`
- **Discount is orange here** — see §16

---

## 15. Wishlist

Header: `← Wishlist / 72 items` · edit icon · bag with badge.

Then: lavender address pill · `Collections` and `Out of Stock` buttons · **category circle filters** (Sweaters · Tshirts · Track Pants · Casual Shoes · Trousers · Sports Shoes) · cashback banner with dots · 2-column grid.

Card: rating pill bottom-left · `Add` bottom-right · brand bold · name grey truncated · **₹1590 · `54% OFF` green · struck ₹3490** · `Delivery on Aug 28 ⚡EXPRESS⁺` · then a three-icon action row: **trash | move-to-bag | share**.

Out of stock: image desaturated, grey `OUT OF STOCK` band across the middle, `Similar` button replaces `Add`, trash icon turns red, no price discount line.

**Where the Tier-1 comparison line goes:** directly beneath the price row, above the delivery line. It is the only horizontal band in the card not already carrying commerce information.

---

## 16. Discount colour is surface-dependent

| Surface | Discount treatment |
|---|---|
| Home grid, carousels, Myntra Recommends | **orange** |
| Wishlist | **green** |

Not an inconsistency to correct — reproduce it. Getting this "wrong" the right way is the kind of detail that makes a mock read as real.

---

## 17. Orders — and this is where the feature's data already lives

Header `← My Orders`, then `Search` field + `Filters` button, a promo strip, a *"Frequently bought by shoppers like you"* carousel, then order groups.

Each group: a status header with an icon, then item cards.

**Observed statuses — these map one-to-one onto the anchor eligibility rule:**

| Status shown | Colour | Anchor eligible? |
|---|---|---|
| `Delivered` | green | ✅ yes |
| `Delivered (Replacement)` | green | ✅ yes |
| `Cancelled` — *"As per your request"* | dark | ❌ no |
| `Refund Credited` — *"Your refund of ₹1249.00 for the return has been processed"* | dark | ❌ no |

**`context.md` §3's exclusion rule needs no new data.** Returns and cancellations are already first-class, already labelled, already distinguishable in Myntra's own order vocabulary. The filter is `status ∈ {Delivered, Delivered (Replacement)}`.

Item card: thumbnail · brand bold · product name · `Size: 11` · chevron. Beneath it: `✕ Exchange/Return window closed on Tue, 5 Nov 2024`.

Then a lavender review strip: five outline stars, *"Review & get a chance to win MynCash!"* — **the "reviewed" memory-strength signal in the anchor rule is a real, observable state**, not an invention.

---

## 18. The finding that most improves the design

Every delivered order carries:

> **Who is this purchased for?**   `[ Arvind ]`   `[ Add Profile ]`

**Myntra already attributes each order to a named person.** Profile also shows `Arvind's Preferences — Basic Details, Size, Hair & Colour Match` with an `Add` control for additional profiles.

Three consequences:

1. **The wardrobe filter gains a required clause.** Anchors must be `purchasedFor === activeProfile`. Without it the engine would compare a man's jeans against a kurta bought for his mother — the single most embarrassing failure this feature could produce in front of leadership
2. **The gift / bought-for-someone-else edge case is solved with existing data**, not heuristics. Carry it into `edgecase.md`
3. **It strengthens the moat argument.** The reference set isn't just "orders" — it is orders *attributed to a person*, with sizes and preferences already attached. That is further from a competitor's reach than a purchase log, and it is infrastructure Myntra has already built

---

## 19. Profile

`← My Profile` · MynCash pill · `Help`. Avatar, name, then `GLAM CLAN ›` and `M INSIDER Select ›` pills.

Cards: profile switcher + `Arvind's Preferences` → **My Orders · Wishlist · Cashback** → Rewards & Coupons (MynCash · Coupons · My Prizes · Gift Cards) → Payments & Currencies · Manage Account & Address → Help Centre · Myntra Suggests · Settings · Legal & Policies → `LOG OUT` (pink outline) → `APP VERSION 4.2608.20`.

---

## 20. Still missing — the one screen that matters most

**No PDP screenshots.** It is the screen the feature lives on.

Part 1 §4 gives the widget order and §5 the section names from the live payload, so the *structure* is known. What is not known is the app's **visual** treatment of:

- The size chip row and the `SIZE CHART` affordance
- **The size recommendation itself** — Tier 1 has to occupy that exact slot, and matching it is the whole "native, not bolted on" claim
- The price block and `ADD TO BAG` / `WISHLIST` button pair
- How `CONTENT_GROUPS` renders as accordions

Two screenshots close it: a PDP at the top with sizes visible, and the same PDP scrolled to the detail sections.

---
---

# Part 3 — PDP capture

11 screenshots. Nine from the owner's device (The Pant Project men's jeans, style 27313366), **two from a second account where the size recommendation was populated** — that account had the purchase history required to trigger it.

---

## 21. PDP structure, top to bottom

```
top bar        ← · [M  Search in Myntra  🔍] · ♡ · 🛍⁶      (differs from home)
image gallery  "Rising Star" ribbon top-left · rating pill (4.2 ★ | 856) bottom-right
action row     [ 360° ]  [ ♥ filled pink ]  [ share ]        three equal buttons
title          The Pant Project  Men Indigo Blue Slim Fit Stretchable Cotton Jeans
                 ^bold brand      ^regular name, same line, wraps
price          MRP ₹3,490  ₹1,590  [54% OFF!]              Brand Store ›
                 ^struck   ^bold   ^pink ribbon tag          ^underlined
MEGA DEAL      Get at ₹1,471 (orange underline)  [Extra ₹119 Off · green]
               With ▪ Bank Offer                             Details ›
colour         Colour Blue  →  variant thumbnails, selected = pink border
SIZE           Select Size            |  Size Chart ›
               ★ THE RECOMMENDATION SLOT — §22
               size chips · disabled sizes greyed with a strike
               "1 left" in orange under a low-stock size
CTA            [ Buy Now · outline ]  [ Add to Bag · filled ]
delivery       Delivery & Services · address + Change · EXPRESS⁺ card
               Pay on Delivery available · Hassle free 14 days Return & Exchange
seller         Seller: BIG BLUE APPARELS ›
details        Product Details / Size & Fit / Material & Care   ← one bordered card
badges         Genuine Product · Quality Checked
returns        Easy 14 days returns and exchanges
similar        Similar Products · You may also like
reviews        Ratings & Reviews · photo strip (+19) · Customer Reviews (109)
looks          Style this Look — Look 1/2/3 · "AI-Powered Look" · Buy This Look
studio         Styling Ideas from Studio — creator UGC
more info      Product Code: 27313366 · View More
recirc         Products you may like — All / Similar / Your Next Favourites
```

Real `Material & Care` on this SKU: **"80% Premium Cotton, 17% Polyester & 3% Elastane · Machine Wash."** Fibre, not hand. Second independent confirmation of §6.

---

## 22. The size recommendation — two states

### State A · no history (owner's account)

Between `Select Size` and the chips, a **lavender card**:

```
┌────────────────────────────────────────────────────┐
│ 🧵  Not sure what size to buy?   [ Try Size Finder ]│
└────────────────────────────────────────────────────┘
```

**Myntra does not go silent when it cannot recommend. It shows an invitation.** See §24 — this challenges a decision in `context.md`.

### State B · history present (second account)

```
Size: XS                                    Size Chart ›
GARMENT: Bust 40.0in                        ← grey sub-line

[XS]  [ S̶ ]  [ M ]  [ L ]  [ XL ]
 ^dark navy fill, lavender ring   ^disabled, struck
                          1 left  ← orange

┌────────────────────────────────────────────────────┐
│ We Suggest Size XS            [ ✦ Why XS for me? ] │
│  ^indigo bold                   ^lavender pill      │
└────────────────────────────────────────────────────┘
Tag past purchases & get right size recommendations   ← grey
```

**The accent family is indigo and lavender — not pink.** Myntra reserves violet for AI-derived personalisation. Pink is commerce; violet is intelligence. Feels Like must live in the violet family or it will read as a promotion.

---

## 23. The explainer sheet — the single most important capture

Tapping `Why XS for me?` opens a bottom sheet:

> **`Size XS`** *is recommended for you.*                    `Harshita ⌄`
>
> Based on your **past purchases** of **Tshirts**, specifically brands like **HRX by Hrithik Roshan** and **Roadster** with an **Oversized** fit, we recommend an **XS** for this glitchez T-shirt. Your previous similar items with a **Relaxed Fit** also often led to an **XS** or **S** size, further supporting our suggestion.
>
> | | |
> |---|---|
> | 🔷 **Garment Type** | You've consistently **retained** XS for Tshirts in brands like HRX by Hrithik Roshan and Roadster. |
> | 🔷 **Fit** | For Tshirts, you've kept XS in Oversized fit and XS or S in Relaxed Fit. |
> | 🔷 **Brand** | Brands like HRX by Hrithik Roshan and Roadster, where you've bought Tshirts, guided our recommendation. |
>
> ✦ **Generated By AI**
> ───────────────────────────────
> Do you find this helpful?   `Yes`  `No`
>
> **[ Okay, Got it ]**  ← full-width pink

### Why this changes the project

**1. Feels Like is not a new paradigm. It is the existing one, extended.**

Myntra already writes *"Based on your past purchases of Tshirts, specifically brands like HRX and Roadster…"* — comparative, anchored to owned garments, in prose. That is precisely the rhetorical move in `problemstatement.md` §15.1. The feature does the same thing along the axis they don't cover.

> *"You already do this for size. We're proposing you do it for feel."*

That is a far easier ask than a new capability, and the artefact can demonstrate it side by side on one screen.

**2. "Retained" — returns-as-signal is already in production.**

> *"You've consistently **retained** XS…"*

Kept-versus-returned is already the discriminating input to Myntra's recommendation. `context.md` §3's exclusion rule is **not a proposal — it is Myntra's own logic**, applied to a different attribute.

**3. The profile switcher pattern exists.** `Harshita ⌄` in the sheet header is exactly the control Tier 1's anchor switcher should copy.

**4. `Generated By AI` is their established provenance label.** Tier 2's provenance line (`architectureplan.md` §8.2) should use this treatment rather than inventing one.

**5. And the quiet irony, worth one line on a slide.** The sheet ends with **"Do you find this helpful? Yes / No"** — *perceived diagnosticity*, the exact measure `problemstatement.md` §11.4 identifies as the reason the field missed this for twenty years. Myntra is measuring whether users **feel** helped. Feels Like proposes measuring whether they **decided**.

---

## 24. An open decision this capture forces

`context.md` §2.2 settled abstention as **absence** — when there isn't enough to say, render nothing, "exactly as the size recommendation behaves."

**That premise is now falsified.** The size recommendation does not go silent (§22, State A). It degrades to an **invitation**: *"Not sure what size to buy? · Try Size Finder"*, plus the standing prompt *"Tag past purchases & get right size recommendations."*

Three options:

| Option | Argument |
|---|---|
| **Absence** | Original decision. Maximum restraint, nothing to be wrong about |
| **Invitation** | What Myntra actually does. Turns the empty state into reference-set growth — the moat compounds *because* of the gap. Strictly more native |
| **Invitation only where actionable** | Invite when the user could supply the missing anchor; stay silent when the catalogue is thin. Honest in both directions |

**Settled 27 Aug: option 3.** Invite when the missing piece is the shopper's to supply, stay silent when it is Myntra's. Recorded in `context.md` §2.2; truth table in `edgecase.md` §3.

---

## 25. Everything the PDP capture settles

- Full section order and every component (§21)
- The exact slot Tier 1 occupies, in both populated and empty states (§22)
- The violet accent family for AI personalisation (§22)
- The explainer-sheet pattern Tier 2 should mirror (§23)
- The `Generated By AI` provenance treatment (§23)
- The profile-switcher control for anchor switching (§23)
- Size chip states: selected (dark fill + lavender ring), available (outline), disabled (greyed + struck), low stock ("1 left", orange)
- Second confirmation that composition is the only fabric data on the page (§21)

**Nothing further is blocking the build.**

---

## 26. The size sheet — captured 28 August

Five frames of the Buy Now path (`Docs/ss/Buy-now flow/`) and three of the Add
to Bag path (`Docs/ss/Add to bag size flow/`). **This section supersedes
`CLAUDE.md`'s P4 decision that the size sheet is "a screen we do not invent".**
It is no longer invented. It is captured.

**One component, two callers.** The sheet is identical for both buttons; only
the pink CTA differs — `DONE` from Add to Bag, `Buy Now` from Buy Now.

### Before a size is chosen

- Scrim over the darkened PDP; the sheet rises from the bottom
- `Select Size` bold left, `Size Chart ›` pink right
- The chip row, horizontally scrollable. **Each chip carries the price for that
  size underneath the label.** Unavailable sizes are greyed and struck
- `7 left` in orange under a low-stock chip, exactly as on the PDP
- Add to Bag only: a checkbox — *"Show sizing used by U.S. Polo Assn."* —
  switching the chips between the numeric scale (38 · 40 · 42 · 44 · 46) and the
  brand's own (S · M · L · XL · XXL). Prices follow the chip position
- Full-width pink CTA

### After a size is chosen

- The heading becomes `Size: 34` / `Size: L`
- A measurement line appears beneath it: `BODY: To Fit Waist 34.0in` on the
  Buy Now frame, `GARMENT: Chest 45.0in` on the Add to Bag frame
- The chosen chip fills dark, as on the PDP
- A summary row appears above the CTA:
  `Seller: <NAME>` over `Delivery by Sun, 30 Aug - <pincode>` on the left;
  `MRP ₹2199` struck over `₹1473 (33% OFF)` in orange on the right

---

## 27. Buy Now is a single-item path, and it does not touch the bag

The frame that settles it: the bag badge reads **6** throughout, and the
`Review Order` screen shows **one garment** with `Total MRP ₹3,490` — the
viewed jeans' MRP alone. Buy Now does not add to the bag, does not check out
what is already in the bag, and does not pass through Bag → Address → Payment.

### `Review Order` — one screen, top to bottom

1. Back arrow · `Review Order` bold · **`You're saving ₹1,900` in green
   underneath it**, in the header itself
2. `Delivery Details` section label with a pin glyph
3. Address card — name in bold then the full address, then `Change Address ›`
   in pink
4. Attached under it, on a grey ground: the garment thumbnail, `Delivery by
   2 days` bold, `Size: 34` grey
5. `Coupons & Bank Offers` section label with a coupon glyph
6. Coupon card — `Save ₹150 with MISSEDYOU` bold, the terms in grey beneath
   (*"10% off upto Rs. 150 on minimum purchase of Rs. 1199"*), a pink outline
   `Apply` button at the right, and `All Offers ›` beneath
7. `Price Details` section label with a tag glyph
8. Price card — `Total MRP ⓘ` · `Discount on MRP` in green · `Platform Fee`
   with a pink `Know More` · dashed rule · `Total Amount` in bold · then a mint
   band reading `You're Saving ₹1,900` in green
9. Sticky foot, two rows: `Choose payment method` with a wallet glyph and a pink
   `Select` at the right, then the full-width pink `Confirm & Pay ₹1,613`

**`Select` and `Confirm & Pay` lead to the same payment screen** — confirmed by
Arvind, 28 Aug.

There is **no Bag · Address · Payment stepper** on this screen. It is not part
of that flow.
