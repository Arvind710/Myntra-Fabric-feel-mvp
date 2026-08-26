# problemstatement.md — Feels Like

Document 1 of 5. Precedes `architectureplan.md` → `edgecase.md` → `evals.md` → `implementationplan.md`.

Derived from `PROJECT.md` (research and strategy) and `context.md` (build context). Section references (§n) point into `PROJECT.md` unless stated.

**Naming note:** this document uses **Unresolved Intenders** for the target segment, per the recommendation in §4. That decision is still formally open. If it changes, change it here first — every downstream document inherits it.

---

## 1. The problem in one line

> When a shopper has saved an item they still want and can afford, and the only thing between them and the bag is whether the garment is *what the photos imply* — how the fabric feels, how it is made, what colour it actually is — Myntra gives them fragments and never a verdict. So the decision gets made inside thirty days, somewhere else.

---

## 2. The problem, formally

| | |
|---|---|
| **Actor** | An Unresolved Intender — a shopper in an item-episode with intent, without a settled decision, who would buy the moment they decided |
| **Situation** | They have located a wishlisted item and are on its product page |
| **Obstacle** | Description uncertainty: they cannot establish the garment's tactile and visual characteristics from the listing |
| **Current behaviour** | They work — 40 minutes median, 2.9 sources — and assemble a partial answer |
| **Failure mode** | The search terminates on exhaustion, not on an answer |
| **Cost** | 7 of 12 competitor-lost episodes carry this doubt. Not abandonment — **substitution** |
| **Why unsolved** | The industry measures returns, and this doubt does not convert into returns. It converts into not buying at all |

**Job to be done**

> *When I've saved something I can't verify from the page, I want a verdict I trust — so the checking ends instead of sending me somewhere else.*

---

## 3. The business metric and the unit mismatch

**Assignment metric:** increase the percentage of users who purchase at least one item from their wishlist within 30 days of adding it.

**Constraint:** no monetary incentives — no discounts, coupons or cashback.

**The mismatch to state out loud rather than hide.** The business metric is **user-level** ("at least one"). Every stage metric beneath it is **item-level**. To move a user-level metric you do not need to convert wishlists; you need to convert each user's *single most-ready item*. That is a materially different product from "make people buy their saved lists."

**A second mismatch, equally deliberate.** The metric is a wishlist metric. The drop-off is at Stage C, which happens on the **item page**. §15.4 follows the evidence rather than the brief's wording, and the prototype places the feature on the PDP. Name this in the deck before anyone asks.

---

## 4. How the problem space was narrowed

One principle, applied at every level of zoom: **map the space exhaustively, then use evidence to pick one branch.** The evidence source changes; the shape does not.

```
business metric
  → funnel stages A–D          ← Stage C, highest drop-off
  → segments within Stage C    ← Unresolved Intenders (the addressable one)
  → decision layers L0–L5      ← L1, "is it what it appears to be"
  → stages within L1           ← fabric feel · construction · colour
  → workarounds for those      ← they produce fragments, not verdicts
  → that's the problem
```

### 4.1 Stage selection

| Stage | Metric | Population |
|---|---|---|
| A · Recall | % of wishlist-adders who open the wishlist within 30 days | saved, never came back |
| B · Wishlist-level | % of openers who click into the item they came for | opened, couldn't get to it |
| **C · Item-level** | **% of item-viewers who click Add to Bag** | **found it, didn't add it** |
| D · Cart-level | % of add-to-bag users who complete purchase | added, didn't pay |

**Stage C has the highest drop-off.** Stated weakness, volunteered rather than waited for: only 7 of 29 respondents (24%) say they *usually* stop at Stage C, and within the winning layer it is 2 of 10. Stage C is where *these episodes* happened, not where these people habitually stall.

### 4.2 Segment selection

**The governing rule: segments are properties of an item-episode, not of a person.** The same shopper is certainty-blocked on one item and comparison-blocked on the next. Every person-level split — demographics, wishlist frequency, loyalty — is rejected on this basis.

```
Located a wishlisted item, didn't add to bag
└─ Q1: Is there intent to purchase?
   ├── NO ──────────→ ① Collectors            (reference · aspirational · price-watching)
   ├── NOT ANY MORE → ② Lapsed Intenders      (desire cooled · bought elsewhere · need passed)
   └── YES ─→ Q2: Waiting on an external condition?
              ├── YES → Waiters
              │         ├─ decided   → ③ Committed Waiters
              │         └─ undecided → ④ Hesitant Waiters
              └── NO  → ⑤ UNRESOLVED INTENDERS ★
```

**Strict definitions.** Unresolved Intender: has intent · has **not** decided · would buy the moment they decide. Waiter: has intent · **has** decided · waiting on an external event.

Separated by **decision state**, not by the presence of an external gate. An undecided shopper with a wedding coming up is still an Unresolved Intender — the occasion isn't blocking them, the indecision is.

**Barriers are not segments.** The 53 hypotheses across 11 sub-themes are barrier categories; one person carries several at once, so they cannot be mutually exclusive.

### 4.3 Layer selection — the decision journey

Six layers, ordered by **cost of evaluation**: cheap binary screens first, effortful judgments later.

| Layer | Question | Stages |
|---|---|---|
| L0 | Do I still want it? | context loss · desire decay · habituation · trend |
| **L1** | **Is it what it appears to be?** | **material · colour · construction · styled photos · seller trust** |
| L2 | Will it work for me? | size choice · fit on shape · style suits me · occasion · wardrobe gap · duplication |
| L3 | Is it the best option? | set comparison · incomparable · search incomplete · cross-platform |
| L4 | Is it worth it? | value unknowable · anchoring · cheaper elsewhere · affordability |
| L5 | Should I commit now? | cost of error · validation · permission · no trigger · stock |

Distinctions that carry weight: **trend** (L0, a fact about the item) vs **style** (L2, a fact about the person) · size choice, fit-on-shape and style-suits-me are three different products · wardrobe gap and duplication point in opposite directions · **validation** ("does this look good?") vs **permission** ("can we afford this?") · **S10** value-unknowable, solvable without money, vs **S11c** affordability, not solvable.

**A prediction that survived contact.** H4.1 was stated a priori: value doubt is *dependent* on quality doubt, because value is a ratio and unresolved quality makes it uncomputable. All 10 respondents with hot value-doubt had at least one other hot doubt; 8 were also L2-hot and 6 also L1-hot, against a 38% baseline. A framework prediction that held is worth more than a finding that merely emerged.

---

## 5. Why L1 — the four independent grounds

The three measures of "which layer matters" **disagree**. Report the disagreement; resolving it is the argument.

| Layer | Weight (mean intensity) | Priority (named as the one to clear) | Sufficiency (would clearing it have been enough?) |
|---|---|---|---|
| L0 | 0.72 | 5 | 3 of 5 |
| **L1** | 1.21 | **10 · 34%** | 8 of 10 |
| L2 | **1.41** | 6 | **6 of 6** |
| L3 | 1.24 | 4 | 2 of 4 |
| L4 | 1.21 | 2 | 1 of 2 |
| L5 | 0.83 | 2 | 1 of 2 |

**L1 wins on four grounds:**

1. **It leads on priority** — 10 of 29, 34%, the largest single share
2. **Near-top sufficiency** — 8 of 10 said clearing it alone would have been enough
3. **Recoverable loss mode** — see §6
4. **Open competitive ground** — Myntra already owns L2 at ~85% catalogue coverage

### 5.1 Why L2's higher weight is misleading — the deepest point in the dataset

L2 is carried at maximum intensity by **16 of 29** — the most widely felt doubt in the study. But only 6 named it as the one to clear, and it costs **half as much to work through**: 16 minutes median against L1's 40. Sufficiency is a perfect 6 of 6.

**Widely felt · cheap to resolve · rarely blocking. That is the signature of a solved problem.**

The intensity question measures how *present* a doubt is, not how *unresolved* it is. On L2 it is picking up the residue of an investment that already worked — Myntra's AI size-and-fit layer, sub-2-second, ~85% of the catalogue.

### 5.2 Priority is a solvability judgment, not a severity judgment

8 of 29 named a layer that was **not** their own intensity maximum, and they downgraded consistently in one direction: from diffuse heavy doubts (L2, L4) toward specific answerable ones (L1, L0).

Read that question as *"which of these could someone actually settle for me."* It is the most decision-relevant thing in the survey.

---

## 6. The loss mode — why L1 is worth more than its share

| Binding doubt | n | Myntra | Elsewhere | No purchase |
|---|---|---|---|---|
| L0 still want it | 5 | 2 | 1 | 2 |
| **L1 matches the photos** | **10** | **3** | **7** | **0** |
| L2 works for me | 6 | 3 | 1 | 1 (+1 stock) |
| L3 best option | 4 | 1 | 0 | 3 |
| L4 worth the money | 2 | 0 | 2 | 0 |
| L5 ready today | 2 | 0 | 1 | 1 |

**L1 has zero abandonment. L3 is nearly pure abandonment.**

L1 loss is **transferred revenue** — it exists, and a competitor is collecting it. L3 loss is revenue that **never existed**. Under an addressability criterion these are not comparable opportunities, however similar their raw counts look.

**Read the leak from the other direction — this is the sharper version for a slide:**

> Of the 12 episodes lost to competitors, **7 share one doubt.** The 9 Myntra wins are spread across four doubts with no dominant one.
> **Concentrated leak, diffuse wins.**

### 6.1 The demand does not evaporate — it relocates

**Only 2 of 29 decided against the item. 21 of 29 spent money.**

| Outcome | n |
|---|---|
| Bought on Myntra | 9 |
| Bought something **similar** elsewhere | 9 |
| Bought the **same item** elsewhere | 3 |
| Still deciding | 5 |
| Decided against it | 2 |
| Sold out | 1 |

**41% bought elsewhere**, and substitution beats platform-switching 9 to 3. They were not price-shopping the same SKU. They abandoned an item they could not verify and chose one they felt safer about.

> *Flag before this reaches a slide:* confirm the survey wording for "bought something similar" unambiguously meant off-Myntra. It carries the largest number in the study.

### 6.2 Thirty days is not the constraint

**Every still-undecided episode is less than a month old** — four of the five within the previous week.

Of the **10** episodes where the clock had fully run: 3 Myntra · 5 elsewhere · 2 rejected · **0 still open.**

The decision always gets made inside the window. It just gets made somewhere else half the time.

> **The metric fails in the middle, not at the boundary — which is why a reminder cannot fix it.**

Both active rejections sit in the oldest bucket. Deciding *against* something is slow; leaking to a competitor is fast. *(Base of 10 — report as counts, claim no significance.)*

---

## 7. The mechanism — partial answers sustain the search

This is the finding that rules out the obvious solution, and it is the single most important paragraph in this document.

**"Partly" is the modal resolution — 15 of 29 · 52%.**

| Resolution | Bought on Myntra | Returned to the item same day |
|---|---|---|
| Clear answer | 3 of 5 · 60% | **4 of 5** |
| **Partly** | **3 of 15 · 20%** | **1 of 15** |
| Nothing | 2 of 5 · 40% | 0 of 5 |

> **Partial resolution converts worse than no resolution.**

And **more effort produces partial answers, not complete ones.** Mean attempts: partly **3.20**, clear **2.80**, nothing **2.00**. Working harder moves you deeper into the worst-converting state.

**Why.** Each source answers a fragment. Composition gives fibre, not hand. Zoom gives weave, not weight. Reviews give an opinion, not a property. The fragments do not sum into a verdict, so the search terminates on exhaustion.

> **Myntra supplies information to 20 of 29 doubters. It supplies a verdict to 5.**

Half of the leaked episodes are partial-answer cases (6 of 12), against a third of the Myntra wins.

**Return latency is a symptom, not a cause.** Full resolution → same-day return 4 of 5. Partial → 1 of 15. Resolution quality determines both the delay and the loss. Any solution aimed at the delay is treating the symptom.

**Measurement correction that sharpens this.** The original funnel coded "got an answer" as *yes OR partly*, making 8 of 10 look resolved. With **resolved = yes only**, it is **3 of 10** — and every one of those 3 returned to the item, 2 of 3 bought on Myntra. **Resolution is the only broken step.** (§10.1)

### 7.1 The design consequence

Any intervention that adds another fragment is predicted **by this data** to perform worse than showing nothing at all.

That single line disqualifies the entire default solution space: spec panels, badge rows, gauge dashboards, more photographs, richer zoom, 3D, AR, review summaries. They all add fragments. None produces a verdict.

---

## 8. Inside L1 — and the concentration collapse

Within L1, base 10:

| Sub-doubt | n |
|---|---|
| Fabric feel | 4 |
| Construction | 3 |
| Colour | 2 |
| Styled photos | 1 |
| **Seller authenticity** | **0** |

**The zero is load-bearing.** It separates *this is a representation problem* from *this is a trust problem*, and it independently reproduces a distinction the academic literature draws (§11.1). It also closes off the entire authenticity-badge solution branch.

**The concentration collapses one level down.** Across the full sample, 16 of 28 stages were named, and the largest holds only **4 of 29 · 14%**. The 34% concentration at layer level evaporates at stage level.

> **Scoping rule that follows: build at the doubt, instrument at the stage.**
> A fabric-feel-only tool reaches **14%**. A "can I trust this is what it looks like" capability reaches **34%**.

This is why the prototype covers fabric, construction *and* colour rather than fabric alone, and why the catalogue is designed so each product proves a different tactile dimension (`context.md` §5).

---

## 9. What the shopper does today, and where it breaks

| Channel | Predicted failure point | Visible in Myntra's data? |
|---|---|---|
| R1 On-platform evidence | resolution | yes |
| R2 Off-platform verification | return | no |
| R3 Ask a person | resolution + return | no |
| R4 Self-reference | invocation | no |
| R5 Physical try-on | return | no |
| R6 Buy-to-try | invocation | yes |
| R7 Switch platform | return | no |
| R8 Wait it out | resolution | partially |

**The original headline was that four of eight channels fail at *return* rather than resolution — the doubt gets cleared for free by YouTube and friends, and the answer simply arrives detached from the item.**

**The data inverted this.** Return is not broken. **Resolution is.** §10.1 documents the correction; §7 above is the corrected version.

**What survives, and it is strong:** everything Myntra can *observe* resolves fast and converts. Everything slow is invisible to them. Their dashboards would show healthy review engagement and no evidence of a problem at all.

> That is the argument for why this required qualitative discovery rather than analytics — and it is the answer to "why hasn't your data team found this."

### 9.1 Nobody is passive

**10 of 10** L1 doubters attempted something. 40 minutes median, 2.9 sources. This is not an engagement problem and cannot be treated as one.

**And they attempted it on the product page.** That is where the behaviour already is — one of the reasons §15.4 places the feature there rather than in the wishlist.

### 9.2 It is not a social problem

**1 of 29 handed the decision to a person. 17 of 29 read what strangers wrote.**

The behaviour is overwhelmingly **passive evidence consumption**, which is an evidence-quality problem, not a collaboration problem. (§10.2 corrects a callout in the shipped analysis that claimed the opposite; the table beneath it was already right.)

### 9.3 How it feels

Pick up to two, base 29: **tired 14 · 48%** · **annoyed Myntra couldn't tell me 9 · 31%** · worried I'd regret it 8 · nothing much 5 · anxious about stock 5 · annoyed with myself 4 · something felt off 3 · relieved to defer 1.

**Annoyance concentrates in people who bought something** — 4 of 9 Myntra buyers, 4 of 12 elsewhere-buyers, **1 of 7** non-buyers. The frustrated respondents are the ones with real intent.

**The feeling maps onto the doubt, not the person.** Certainty-blocked episodes are **tired** (7 of 10). Comparison-blocked are **stock-anxious** (3 of 4). Still-want-it are **annoyed at Myntra** (3 of 5). This is the clearest evidence that these are episode states rather than shopper types.

---

## 10. What the evidence rules out

Negative findings, each closing a branch. Every one is evidence-backed rather than asserted.

| Ruled out | Evidence |
|---|---|
| Ask a friend, share, polls, social decision tools | 1 of 29 asked anyone |
| Reminders, nudges, re-engagement campaigns | 10 of 10 already attempted something — nobody is passive |
| Seller trust badges, authenticity verification | seller authenticity scored **0 of 10** |
| More photos, zoom, 360°, 3D, AR | wrong channel (§11.3); twenty years of this against flat 1–2% conversion |
| Review summaries, "customers say" digests | they produce a corpus; corpora are the 52% partial-answer case |
| Price-drop alerts, discounts, coupons | value doubt never stood alone (H4.1) — and ruled out by the assignment constraint |
| Physical swatch mailers | days, inside a same-day window, across an eight-week catalogue |
| A new fabric measurement standard | the standard already exists and does not answer the question (§12) |

### 10.1 A segmentation that was tested and discarded — keep this

Regular vs occasional wishlist users produced a striking split: **0 of 12 occasional users bought on Myntra; 9 of 17 regulars did** — with identical doubt intensity, attempt counts and time spent.

**Rejected on three grounds:**
1. It is a **person trait**, not an episode property — violates the governing rule in §4.2
2. It is **near-circular** — "saves to a Myntra wishlist regularly" is a Myntra-engagement measure being used to predict Myntra purchase
3. It is **confounded with the metric's own clock** — occasional users' episodes are systematically older (7 of 12 over 30 days, vs 3 of 17)

Rejecting an attractive finding on method reads better than presenting one that survives no scrutiny.

---

## 11. Academic grounding

### 11.1 The construct

**Product uncertainty** (Dimoka, Hong & Pavlou, *MIS Quarterly*, 2012) splits three ways: **description uncertainty** (identifying a product's characteristics), **performance uncertainty** (inferring future performance), **fit uncertainty** (matching characteristics to the buyer's needs).

| Construct | Our layer | Our finding |
|---|---|---|
| Description uncertainty | L1 | 10 of 29 · 7 of 12 leaks |
| Fit uncertainty | L2 | 6 of 29 · Myntra already owns it |
| Seller uncertainty | S3 | **0 of 10** |

Description uncertainty arises from the seller's **inability** to convey the product through the interface — distinct from unawareness of quality, and distinct from *unwillingness*, which is classic information asymmetry.

> **It is a representation problem, not a trust problem.**

Our zero on seller authenticity reproduces that separation from an independent direction.

### 11.2 The tension, handled honestly

Hong & Pavlou found **fit uncertainty has a significantly stronger effect on returns** than quality uncertainty, and named it the most serious problem facing online markets. That is the opposite of our priority, and it should be raised before anyone else raises it.

**Reconciliation — and it strengthens the case rather than weakening it:** they measured **returns**; we measured **non-purchase**.

- Fit uncertainty is resolvable *after* buying → it converts into **returns**
- Description uncertainty cannot be resolved without owning the item → it converts into **not buying at all**

> **The industry optimises for fit because the industry measures returns. The conversion loss sits in the dimension nobody instruments.**

Also: familiarity attenuates fit uncertainty but **not** description uncertainty. Myntra's personalisation machinery — reaching ~90% of MAU — therefore *structurally cannot touch L1*.

### 11.3 The result that supports the chosen construction

Need-for-Touch research on online fashion models the chain: information presentation → **haptic imagery** → perceived quality → purchase intention. Experiments find **verbal rather than pictorial information drives haptic imagery**, with an explicit recommendation to supply *textual* haptic information.

> **Words beat pictures for conveying texture.**

That is published evidence against more photography, richer zoom and AR — and *for* a sentence.

### 11.4 The measurement gap — the opening

The dominant solution literature is **Virtual Product Experience** (Jiang & Benbasat): richer, more interactive presentation. Their study measured two things — *actual product knowledge* and *perceived diagnosticity* (how helpful shoppers **believe** the site was).

**Almost the entire downstream literature kept the second and dropped the first.**

A field optimising for perceived diagnosticity would **never detect that partial answers convert worse than none** — because a partial answer feels helpful. That is a plausible mechanism for why twenty years of richer product pages has not moved online fashion conversion off 1–2% against 23–30% in store.

> **The literature has been measuring whether shoppers *feel* helped. We measured whether they *decided*.**

This directly determines the success metrics in §14: never "users found it helpful."

### 11.5 Caution on the AI wave

Early evidence on LLM-assisted shopping: it **assists rather than converts** — ChatGPT referrals under 1% of sessions, with lower conversion, attributed to trust-and-verification behaviour. People get an AI answer and go check it elsewhere.

> **Design consequence: any verdict must be verifiable in place, or it recreates the leak.**

### 11.6 What is absent from the literature

Across the solution literature there is presentation, collaboration and assurance — but **nothing that measures representation accuracy as a property of a listing**, nothing that treats **terminating the search** as the design problem, and **no use of returns as an input** to reducing description uncertainty, despite returns being the field's favourite outcome variable.

---

## 12. Why the industry has not solved this

Not an oversight. A stack of rational constraints.

**The standard already exists.** GSM has a defined ASTM/ISO method. Durability via Martindale and Wyzenbeek. Pilling and colour fastness on 1–5 scales. OEKO-TEX and GOTS for chemical safety and organic tracking.

**And the industry states plainly that it does not answer the question.** Supplier guidance says outright that *GSM is a specification, not a quality indicator* — two fabrics at identical GSM behave completely differently in hand-feel, drape, opacity, durability and wash performance.

**Why fashion e-commerce omits specs anyway** — the best available answer to "why hasn't this been solved":

| Barrier | Detail |
|---|---|
| Information overload | Numbers like GSM and Martindale create friction and cart abandonment |
| Specs ≠ luxury | Premium silk is low GSM; cheap polyester is high. Higher numbers do not mean better |
| **Batch variation and legal exposure** | Fragmented MSME supply chains mean real variation between batches. A stated figure becomes false-advertising exposure. **Staying vague is legal protection, not laziness** |
| Testing economics | Lab testing is unviable for ultra-fast seasonal inventory on an eight-week catalogue |

**Self-declaration is not a viable input either** — supplier-stated GSM carries ±10–15% tolerance as standard, and exaggeration is common.

### 12.1 The size analogy, and why it argues *against* a new standard

Size standards exist and failed so comprehensively that Myntra had to build an AI size-and-fit layer on top of them.

But the failure modes differ:

- **Size fails because the property is *relational*** — a 32 means nothing without a body
- **Fabric fails because the scale is *uninterpretable*** — 180 GSM means nothing without a referent

> **Ours is the interpretability failure. A new measurement solves the part that isn't broken.**

### 12.2 The liability constraint is slipped, not fought

A **relative comparison to the shopper's own garment** is a prediction about *experience*, not a specification claim about the *product*. It sidesteps the false-advertising exposure that keeps specs off the page — which is why this construction is available when a spec table is not.

### 12.3 The capability already exists inside Myntra

Myntra does **not** hold lab-tested mechanical fabric metrics for third-party items. But its size-and-fit layer already **predicts stretch coefficient** from text attributes, historical returns and computer vision — and surfaces it as size explainability: *"we recommend Large because this garment is rigid, zero-stretch denim and runs small at the waist."*

> **The prediction exists. Only the expression is missing.**

The contribution is the **expression layer**, not the prediction layer. This is the most credible and least attackable claim available, and it substantially de-risks the build.

---

## 13. Why this problem is worth solving — the commercial case

| Figure | Value |
|---|---|
| Myntra FY25 revenue | ₹6,043 crore, EBITDA-positive since late 2023 |
| MAU | ~60–70 million |
| India fashion return rate | 25–35% (online ~30% vs ~10% offline) |
| Share of returns caused by fit and sizing | roughly half |
| Fully loaded cost of an apparel return | ≈ $30/item — 50–66% of product price on a $45–55 item |
| Returned stock reselling at full price | **~48%** |
| Size-and-fit catalogue coverage | ~85%, sub-2s |
| Fashion e-commerce conversion | 1–2% online vs 23–30% in store |
| M-Now | 30-minute delivery, 940+ pincodes, scaling toward 100,000+ styles |

**A return is a permanently impaired unit, not a refunded sale.** That reframes the entire economics.

**Why the no-money constraint is strategy, not a handicap.** Nykaa Fashion GMV +37% YoY; Meesho ~70M DAU; Amazon 28–32% GMV share. Discounting is exactly the lever a margin-focused, recently-EBITDA-positive business will not pull.

**A counterintuitive figure to pre-empt on the risks slide:** a study across ~496,000 items found size-finder users slightly **more** likely to return, while each quarterly increase in use raised CLV ~7.5%. **Resolving uncertainty reallocates returns rather than reducing them.** Therefore the honest headline is *contribution margin per wishlist-adder*, the guardrail is *return rate on wishlist-sourced orders*, and the real diagnostic is the **return-reason mix shifting from "didn't fit" toward "changed my mind."**

**One open probe:** 30-minute delivery makes buy-to-try structurally cheap, yet only **2 of 29** used it. Worth an interview question.

---

## 14. What "solved" means — success criteria

Not *"users found it helpful."* That is perceived diagnosticity — the measure that let the field miss this for twenty years (§11.4).

| Criterion | Baseline |
|---|---|
| Share of doubts reaching **fully resolved** | 5 of 29 |
| **Same-day return to the item** | 4 of 5 among fully resolved; 1 of 15 among partial |
| Purchase within 30 days | the assignment metric |
| Return rate on wishlist-sourced orders | **guardrail** |
| Return-reason mix | diagnostic: *didn't fit* → *changed my mind* |

**The primary criterion is the elimination of the "partly" state, not the addition of information.** A solution that raises information supplied while leaving resolution partial is predicted to make things worse.

---

## 15. What is explicitly *not* the problem

Guarding scope now prevents drift in the next four documents.

| Not the problem | Why |
|---|---|
| Fit and sizing | L2. Myntra owns it at ~85% coverage, 6 of 6 sufficiency, 16-minute median. A solved problem |
| Seller authenticity and counterfeits | 0 of 10. A trust problem; ours is a representation problem |
| Price and affordability | Ruled out by the constraint; and value doubt never stood alone (H4.1) |
| Discovery and choice-set expansion | L3 — and L3 loss is revenue that never existed |
| Delivery speed and logistics | L5, attacked through M-Now, not through product |
| Wishlist recall and re-engagement | Stage A. Every undecided episode is under a month old; the metric fails in the middle, not at the boundary |
| Desire decay | L0 — real, open, and a different product |

---

## 16. The evidence base, stated honestly

41 responses · **29 analysable** · fielded August 2026.

| Caveat | Detail |
|---|---|
| **24 of 29 were never screened** | Only the 5 pre-removal respondents self-declared. Segment membership is inferred for the rest |
| **Intensity scale collapsed** | Designed 0–4, realised 0/1/2. Layer means cluster 0.72–1.41. This is why 27 of 29 register as "soft" and why the three layer measures disagree |
| **10 of 29 recorded no doubt at maximum intensity** | 9 of those 10 fall in the unscreened epoch |
| Self-reported recall | Corroborates directionally. Not behavioural proof |
| No demographics | Deliberate — behavioural segmentation. Life stage to be captured in interviews |
| No significance claimed | Bases under ten are written as counts. The claim is **convergence across independent measures**, not statistical power |
| Interviews outstanding | 5–6 planned, not yet conducted |

**Survey design decisions that protect the findings:** qualification by episode recall rather than wishlist inspection (segments are episode states) · "most recent" episode rather than "most memorable" (memorable biases toward extremes) · the drop-off-stage question records but never routes (screening on it would bias the funnel distribution) · intensity rather than yes/no (binary counterfactuals do not discriminate when four things are unresolved) · workaround options branch across 27 stage-specific blocks · **"Nothing — I just kept opening it"** appears in all 27 blocks in the same position as the null workaround, comparable across stages.

**Interview sampling warning.** 11 firm consents, 7 maybes, 10 declines. **Chase the maybes:** 5 of the 7 maybes bought elsewhere, against 3 of the 11 firm yeses. Recruiting only the easy yeses under-samples the exact group the entire argument rests on.

---

## 17. Risks to this framing

| Risk | Detail | Mitigation |
|---|---|---|
| **The substitutes were on Myntra** | If the "something similar" people bought was on-platform, this is a **routing** problem, not a verification problem — and Open Questions becomes the MVP instead | Interview question 1, asked first and asked of everyone |
| Stage C is episode-specific | Only 24% *usually* stop there | State it before being asked; the loss-mode argument does not depend on it |
| Thin bases | L1 is 10; leak analysis is 12 | Report as counts. Never as percentages of small n |
| Unscreened majority | 24 of 29 inferred | Disclosed in §16 and on the method strip |
| Intensity scale collapse | Weakens the weight measure specifically | Which is why the resolution leans on priority and sufficiency, not weight (§5) |
| Conversion up *and* returns up | Plausible outcome per §13 | Pre-empt on the risks slide; guardrail metric already defined |
| A confident wrong verdict | Worse than nothing | Abstention must be frequent and unembarrassed — implemented as **absence**, not apology |
| Survey wording on "similar" | Carries the largest number in the study | Verify before it reaches a slide |

---

## 18. What the prototype must therefore prove

The bridge into `architectureplan.md`. The artefact is not a general product; it exists to demonstrate exactly these claims to Myntra leadership.

1. **A verdict, not a fragment.** One sentence that ends the search — not another panel to read (§7)
2. **Anchored to something already touched.** The comparison references a garment the shopper owns, because a fact without a referent triggers nothing (§11.3, §12.1)
3. **Verbal first, visual second.** The sentence is the answer; the chart is evidence beneath it (§11.3)
4. **Verifiable in place.** Or it recreates the leak (§11.5)
5. **Silent when unsure.** Abstention as absence, exactly as the size recommendation behaves (§17)
6. **Native, not bolted on.** It must appear to be a Myntra feature that already shipped
7. **Covering the capability, not the slice.** Fabric, construction and colour — 34%, not 14% (§8)
8. **Compounding and visible.** The wardrobe is the moat; leadership must *see* the reference set, and see today's purchase become tomorrow's anchor (§12.2, `context.md` §4)

---

## 19. Open decisions carried into the next document

- **Segment name.** "Unresolved Intenders" used throughout, per §4 of PROJECT.md. Formally still open — settle it before the deck
- Whether listing pages need working filters and sort, or visual-only
- Final lock of the attribute-axis vocabulary — weight, stretch, thickness, opacity, drape/stiffness, colour
- Verification of the "bought something similar" survey wording (§6.1)
