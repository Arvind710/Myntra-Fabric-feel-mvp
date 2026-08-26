# PROJECT.md — Myntra wishlist assignment, full working context

Handover document. Everything established so far, including the reasoning behind decisions — because the reasoning is what's hard to reconstruct. Supersedes `myntra-assignment-context-v2`.

Read alongside `context.md` (the prototype build spec).

---

## 1. The assignment

**Business metric:** increase the percentage of users who purchase at least one item from their wishlist within 30 days of adding it.

**Hard constraints**
- The underlying user problem is not given — it must be discovered
- No monetary incentives in the solution (no discounts, coupons, cashback)
- Product chosen: Myntra

**Deliverables**
| Item | Requirement |
|---|---|
| AI discovery engine | Testable link + one slide explaining how it works |
| Deck | 10 slides max, PDF, font size 14, no fellow name anywhere, message-style slide titles, colour-blind-safe palette, artefacts hyperlinked |
| MVP | Publicly accessible, deployed, interactable |

**Deadline:** 4 September 2026, 3:59 PM IST. Hard cutoff.

**Seven parts:** discovery engine → metric decomposition → 5–6 user interviews → problem definition → deployed MVP → success metrics → risks.

**Assessment (3 mentors, independently):** presentation and how much is conveyed visually rather than as text · clarity and depth of thought in the problem space · creativity of the solution · data and metrics orientation.

**Additional criteria stated for the solution specifically:** does it follow from the discovered problem · is it unique · is it defensible against competitors copying it.

---

## 2. The method

One principle: **narrow fractally.** At every level of zoom, map the possibility space exhaustively, then use evidence to pick one branch. The evidence source changes at each level; the shape doesn't.

```
business metric
  → funnel stages (A–D)        ← pick the biggest drop-off
  → segments within that stage ← pick the addressable one
  → decision layers            ← pick the binding one
  → stages within the layer    ← pick the specific uncertainty
  → workarounds for it         ← find where it breaks
  → that's the problem
```

**One rule that governs all segmentation:** segments are properties of an *item-episode*, not of a person. The same shopper is certainty-blocked on one item and comparison-blocked on the next. Any person-level split (demographics, wishlist frequency, loyalty) is rejected on this basis — see §9.7 for a case where this rule was tested and held.

---

## 3. Metric decomposition — stages A to D

| Stage | Metric | Population |
|---|---|---|
| A · Recall | % of wishlist-adders who open the wishlist within 30 days | saved, never came back |
| B · Wishlist-level | % of openers who click into the item they came for | opened, couldn't get to it |
| C · Item-level | % of item-viewers who click Add to Bag | found it, didn't add it |
| D · Cart-level | % of add-to-bag users who complete purchase | added, didn't pay |

**Unit mismatch to keep visible:** the business metric is user-level ("at least one"), the stage metrics are item-level. To move a user-level metric you only need to convert each user's single most-ready item — a different product from "convert wishlists."

**Engine result:** Stage C has the highest drop-off. Chosen opportunity area.

**Known weakness:** only 7 of 29 survey respondents (24%) say they *usually* stop at Stage C, and inside the winning layer it is 2 of 10. Stage C is where *these episodes* happened, not where these people habitually stall. State this rather than wait to be asked.

---

## 4. Segmentation

**Barriers aren't segments.** The 53 hypotheses across 11 sub-themes (C1–C11) are barrier categories; one person can have several at once, so they can't be mutually exclusive.

**The tree**

```
Located a wishlisted item, didn't add to bag
└─ Q1: Is there intent to purchase?
   ├── NO ──────────→ ① COLLECTORS  (reference · aspirational · feed dismissal · price-watching)
   ├── NOT ANY MORE → ② LAPSED INTENDERS  (desire cooled · bought elsewhere · need passed · duplicate)
   └── YES ─→ Q2: Waiting on an external condition?
              ├── YES → WAITERS
              │         ├─ decided   → ③ COMMITTED WAITERS
              │         └─ undecided → ④ HESITANT WAITERS
              └── NO  → ⑤ TARGET SEGMENT ★
```

**Strict definitions**
- **Target segment:** has intent · has NOT decided · would buy the moment they decide
- **Waiter:** has intent · HAS decided · waiting on an external event

Separated by *decision state*, not by presence of an external gate. An undecided user with a wedding coming up is still in the target segment — the occasion isn't blocking them, the indecision is.

"Ready Buyers" removed: intent plus a settled decision means they add to bag. "Decided but didn't order" is Layer 5 commitment friction inside the target segment's journey.

Demographics deliberately excluded — age doesn't predict decision state.

**OPEN DECISION — segment name.** Working name "Stuck Deciders" has two problems: *stuck* locates the failure in the user, and *decider* describes someone who decides. Recommended: **Unresolved Intenders** (parallels Lapsed Intenders, describes a state not a trait, shares a word with the problem statement). Alternatives: Ready but Unsure, Confidence-Blocked Buyers, Certainty Seekers. "The Last-Mile Undecided" rejected — resists pluralising and possessing, and "last mile" collides with Myntra's delivery usage. **Pick one and use it without a gloss everywhere.**

---

## 5. The decision journey — six layers

Ordered by cost of evaluation: cheap binary screens first, effortful judgments later.

| Layer | Question | Stages |
|---|---|---|
| L0 | Do I still want it? | S1a context loss · S1b desire decay · S1c habituation · S1d trend |
| L1 | Is it what it appears to be? | S2a material · S2b colour · S2c construction · S2d styled photos · S3 seller trust |
| L2 | Will it work for me? | S4a size choice · S4b fit on shape · S5 style suits me · S6 occasion · S7a wardrobe gap · S7b duplication |
| L3 | Is it the best option? | S8a set comparison · S8b incomparable · S9a search incomplete · S9b cross-platform |
| L4 | Is it worth it? | S10 value unknowable · S11a anchoring · S11b cheaper elsewhere · S11c affordability |
| L5 | Should I commit now? | S12 cost of error · S13a validation · S13b permission · S14 no trigger · S15 stock (eliminator) |

**Distinctions that matter:** trend (L0, a fact about the item) vs style (L2, a fact about the person) · size choice / fit on shape / style-suits-me are three different products · wardrobe gap and duplication point in opposite directions · validation ("does this look good?") vs permission ("can we afford this?") · S10 (quality-price ratio, solvable without money) vs S11c (affordability, not solvable).

**H4.1 was a stated a-priori prediction:** value doubt is dependent on quality doubt, because value is a ratio and unresolved quality makes it uncomputable. **The data confirmed it** — all 10 respondents with hot value-doubt had at least one other hot doubt; 8 also L2-hot and 6 also L1-hot against a 38% baseline. A framework prediction that survived contact is worth more on a slide than a finding that merely emerged.

---

## 6. Resolution channels

| Channel | Predicted failure point | Visible in Myntra data? |
|---|---|---|
| R1 On-platform evidence | resolution | yes |
| R2 Off-platform verification | return | no |
| R3 Ask a person | resolution + return | no |
| R4 Self-reference | invocation | no |
| R5 Physical try-on | return | no |
| R6 Buy-to-try | invocation | yes |
| R7 Switch platform | return | no |
| R8 Wait it out | resolution | partially |

**The original headline said:** four of eight channels fail at *return*, not resolution — the doubt is already being cleared for free by YouTube, friends and shop assistants, and the answer simply arrives detached from the item.

**THE DATA INVERTED THIS. See §10.1.** Return is not broken. Resolution is.

**What survives:** the second finding still holds and is strong — everything Myntra can observe resolves fast and converts; everything slow is invisible to them. Their dashboards would show healthy review engagement and no evidence of a problem. That's the argument for why this needed qualitative discovery rather than analytics.

---

## 7. The survey

`stuck-decider-survey-final.html` · 17 questions · ~6 min · 3 exit points · 2 conditional stages.

**Routing**
```
Q1 saves to Myntra wishlist? ─ no → END A
 └ yes → Q2 drop-off stage (recorded, never routes)
    └ Q3 what stops you at add-to-bag?
       ├ decided, waiting / something else → END B
       ├ doesn't happen → END C
       └ couldn't decide → Q4…Q9
          └ Q10 stage (6 blocks, by Q8 layer)
             ├ S15 stock → END D
             └ Q11 workarounds (27 blocks, by Q10 stage)
                └ Q12…Q17
```

**Key design decisions**
- Qualify by episode recall, not wishlist inspection — segments are episode states
- "Most recent" episode, not "most memorable" — memorable biases toward extremes
- Q2 records but never routes — screening on it would bias the funnel distribution
- Q3 is a hard gate, and states the strict definition explicitly ("couldn't decide" reads two ways)
- Q5 item description is a commitment device — forces recall of one concrete instance
- Q7 intensity rather than yes/no — binary counterfactuals don't discriminate when four things are unresolved
- Q8 exists mainly as Q9's referent — deriving from the Q7 maximum breaks on ties
- Q9 is the decisive question — tests whether uncertainties are separable
- Q11 branches on stage (27 blocks) — what you do about size shares nothing with what you do about seller authenticity
- "Nothing — I just kept opening it" appears in all 27 blocks in the same position — the null workaround, comparable across stages

---

## 8. Sample

41 responses · **29 analysable** · fielded Aug 2026.

| Caveat | Detail |
|---|---|
| **24 of 29 were never screened** | Only the 5 pre-Q3-removal respondents self-declared. Membership is inferred for the rest. |
| **Intensity scale collapsed** | Designed 0–4, realised 0/1/2. Layer means cluster 0.72–1.41. This is why 27 of 29 are "soft" and why the three Decision-1 measures disagree. |
| **10 of 29 recorded no doubt at max intensity** | 9 of those 10 are in the unscreened epoch. |
| Self-reported recall | Corroborates directionally; not behavioural proof. |
| No demographics | Deliberate — behavioural segmentation. Life stage to be captured in interviews. |
| No significance claimed | Bases under ten written as counts. The claim is convergence across independent measures. |

---

## 9. Findings

### 9.1 The demand doesn't evaporate — it relocates

**Only 2 of 29 decided against the item. 21 of 29 spent money.**

| Outcome | n |
|---|---|
| Bought on Myntra | 9 |
| Bought something **similar** elsewhere | 9 |
| Bought the **same item** elsewhere | 3 |
| Still deciding | 5 |
| Decided against it | 2 |
| Sold out | 1 |

**41% bought elsewhere.** And substitution dominates platform-switching 9 to 3 — they weren't price-shopping, they abandoned an item they couldn't verify and chose one they felt safer about.

*Verify before this reaches a slide:* confirm Q15's "bought something similar" wording unambiguously meant off-Myntra. It carries the largest number in the study.

### 9.2 Thirty days is not the constraint

**Every undecided episode is less than a month old** — four of the five within the last week.

Of the **10** episodes where the clock has fully run: 3 Myntra, 5 elsewhere, 2 rejected, **0 still open.**

The decision always gets made inside the window; it just gets made somewhere else half the time. **The metric fails in the middle, not at the boundary — which is why a reminder cannot fix it.**

Both active rejections sit in the oldest bucket: deciding *against* something is slow, leaking to a competitor is fast.

*Base of 10 is thin. Report as counts.*

### 9.3 Loss mode differs by layer — this is the tie-breaker

| Binding doubt | n | Myntra | Elsewhere | No purchase |
|---|---|---|---|---|
| L0 still want it | 5 | 2 | 1 | 2 |
| **L1 matches the photos** | **10** | **3** | **7** | **0** |
| L2 works for me | 6 | 3 | 1 | 1 (+1 stock) |
| L3 best option | 4 | 1 | 0 | 3 |
| L4 worth the money | 2 | 0 | 2 | 0 |
| L5 ready today | 2 | 0 | 1 | 1 |

**L1 has zero abandonment. L3 is nearly pure abandonment.** L1 loss is transferred revenue; L3 loss is revenue that never existed. Under an addressability criterion these are not comparable opportunities.

**Read the leak from the other direction — it's sharper for a slide:** of the 12 episodes lost to competitors, **7 share one doubt**. The 9 Myntra wins are spread across four doubts with no dominant one. **Concentrated leak, diffuse wins.**

### 9.4 Decision 1 — the three measures and how to resolve them

| Layer | Weight (mean Q7) | Priority (Q8 pick) | Sufficiency (Q9 yes) |
|---|---|---|---|
| L0 | 0.72 | 5 | 3 of 5 |
| L1 | 1.21 | **10 · 34%** | 8 of 10 |
| L2 | **1.41** | 6 | **6 of 6** |
| L3 | 1.24 | 4 | 2 of 4 |
| L4 | 1.21 | 2 | 1 of 2 |
| L5 | 0.83 | 2 | 1 of 2 |

They disagree. **Resolve as follows:** L1 wins on four independent grounds — leads on picks, near-top sufficiency, recoverable loss mode (§9.3), and open competitive ground (Myntra owns L2 at ~85% coverage).

**Why L2's weight is misleading, and this is the deepest point in the dataset:** L2 is carried at max intensity by **16 of 29** — the most widely felt doubt — but only 6 named it as the one to clear, and it costs half as much to work through (16 min median vs L1's 40). Widely felt, cheap to resolve, rarely blocking. **That's the signature of a solved problem.** Q7 measures how *present* a doubt is, not how *unresolved*. It is picking up the residue of an investment that worked.

**Q8 is a solvability judgment, not a severity judgment.** 8 of 29 named a layer that was not their Q7 maximum, consistently downgrading from diffuse heavy doubts (L2, L4) to specific answerable ones (L1, L0). Read Q8 as *"which of these could someone actually settle for me."*

### 9.5 Decision 2 — and the concentration collapse

Inside L1, base 10: fabric feel **4** · construction **3** · colour **2** · styled photos **1** · **seller authenticity 0**.

**Across the full sample, 16 of 28 stages were chosen and the largest holds 4 of 29 · 14%.** The 34% concentration at layer level evaporates one level down.

**Consequence for MVP scoping: build at the doubt, instrument at the stage.** A fabric-feel tool reaches 14%; a "can I trust this is what it looks like" capability reaches 34%.

### 9.6 The mechanism — partial answers sustain the search

**"Partly" is the modal resolution — 15 of 29 · 52%.**

| Resolution | Bought on Myntra | Returned same day |
|---|---|---|
| Clear answer | 3 of 5 · 60% | **4 of 5** |
| **Partly** | **3 of 15 · 20%** | **1 of 15** |
| Nothing | 2 of 5 · 40% | 0 of 5 |

**Partial resolution converts worse than no resolution.** And **more attempts produce partial answers, not complete ones** — mean attempts: partly 3.20, yes 2.80, no 2.00.

Each source answers a fragment: composition gives fibre not hand, zoom gives weave not weight, reviews give an opinion not a property. They don't add up, so the search terminates on exhaustion rather than on an answer.

**Myntra supplies information to 20 of 29 doubters. It supplies a verdict to 5.**

Half of the leaked episodes are partial-answer cases (6 of 12) against a third of the Myntra wins.

**Return latency is a symptom, not a cause.** Full resolution → same-day return 4 of 5. Partial → 1 of 15. Resolution quality determines both the delay and the loss.

### 9.7 A rejected segmentation, and why (keep this — it's a good slide)

Q1 (regular vs occasional wishlist user) produced a striking split: **0 of 12 occasional users bought on Myntra; 9 of 17 regulars did**, with identical doubt intensity, attempt counts and time spent.

**It was rejected on three grounds:**
1. It's a person trait, not an episode property — violates the rule in §2
2. It's near-circular — "saves to a Myntra wishlist regularly" is a Myntra-engagement measure being used to predict Myntra purchase
3. It's confounded with the metric's own clock — occasional users' episodes are systematically older (7 of 12 over 30 days vs 3 of 17)

Worth showing as the segmentation that was tested and discarded. Rejecting an attractive finding on method reads better than presenting one that survives no scrutiny.

### 9.8 How it felt

Q16, pick up to two, base 29: tired **14 · 48%** · annoyed Myntra couldn't tell me **9 · 31%** · worried I'd regret it **8** · nothing much **5** · anxious about stock **5** · annoyed with myself **4** · something felt off **3** · relieved to defer **1**.

**Annoyance concentrates in people who bought something** — 4 of 9 Myntra buyers, 4 of 12 elsewhere-buyers, **1 of 7** non-buyers. The frustrated respondents have real intent.

**The feeling maps onto the doubt, not the person:** certainty-blocked episodes are **tired** (7 of 10); comparison-blocked are **stock-anxious** (3 of 4); still-want-it are **annoyed at Myntra** (3 of 5). This is what makes the personas episode states rather than shopper types.

### 9.9 Three kinds of stuck episode

**"Can I trust it's real?"** · 10 of 29 · *the leak*. Works hardest — 40 min median, 2.9 things tried. Partial answer half the time. Feels tired. All 10 bought something, 7 elsewhere, none walked away.
> *When I've saved something I can't verify from the page, I want a verdict I trust — so the checking ends instead of sending me somewhere else.*

**"Will it work for me?"** · 6 of 29 · *already served*. Lowest effort — 16 min. Perfect sufficiency. Half convert on Myntra. Size-and-fit at ~85% coverage.
> *When I'm unsure a saved item suits me, I want to know before I order — not after it arrives.*

**"Is it the best option?"** · 4 of 29 · *the dead end*. Stock anxiety 3 of 4. Three of four bought nothing anywhere.
> *When I've saved several things I like, I want to know I've stopped looking at the right one.*

---

## 10. Corrections to the shipped analysis

Both of these are printed in `findings-digest.md` / `analysis.html` as conclusions that their own data contradicts. **Fix before anything goes on a slide.**

### 10.1 The Decision-3 rule fires backwards

It reads the drop at "bought it on Myntra" as *"this wasn't really the blocker — go back to Decision 1."*

Of the 7 in L1 who didn't buy from Myntra, **6 bought similar and 1 bought the same item elsewhere. None abandoned.** Not buying from you is the strongest available evidence the doubt was real and a competitor cleared it.

**Replacement logic:**
```
if drop is at the purchase step:
    if LOST > NONE among non-purchasers:
        → doubt is real, loss is competitive → close the decision on-platform
    elif NONE > LOST:
        → layer may be wrong → revisit Decision 1
    else:
        → mixed loss mode, base too small → report both counts
```

**Related measurement error:** the funnel codes "got an answer" as *yes OR partly*, which makes 8 of 10 look resolved. With resolved = yes only, it is 3 of 10 — and every one of those 3 returned, 2 of 3 bought on Myntra. **Resolution is the only broken step.**

### 10.2 Cross-cut C contradicts its own table

The callout says *"build for the behaviour: a way to ask, and a way for the answer to come back to the item."*

**1 of 29 handed the decision to a person.** 17 of 29 read what strangers wrote. The mode table beneath it correctly labels PASSIVE an evidence-quality problem. **The table is right; the callout is wrong.**

### 10.3 The dashboard's structural flaw

Every chart in `analysis.html` is a marginal distribution — one variable at a time. There is no cross-tab anywhere, and "elsewhere" appears twice in 36KB. Outcome (`q15`) is the study's dependent variable and appears only as a colour in one scatter.

Both errors above follow from that. **Fix: make outcome the y-axis of every chart.** See `claude-code-prompt.md`.

---

## 11. What the evidence rules out

Negative findings, each closing a solution branch. Worth its own slide.

| Ruled out | Evidence |
|---|---|
| Ask a friend, share, polls | 1 of 29 asked anyone |
| Reminders, nudges, re-engagement | 10 of 10 already attempted something — nobody is passive |
| Seller trust badges, authenticity | seller authenticity scored 0 of 10 |
| More photos, zoom, 3D, AR | wrong channel (see §13); twenty years of this against flat conversion |
| Review summaries / "customers say" | produce a corpus; corpora are the 52% case |
| Price-drop alerts | value doubt never stood alone (H4.1); also ruled out by the constraint |
| Physical swatches | days, in a same-day window, across an eight-week catalogue |

---

## 12. Market and competitive analysis

*All figures verified via search Aug 2026. Re-verify before the deck.*

### 12.1 Layer coverage — the differentiation finding

| Layer | Myntra's coverage | Verdict |
|---|---|---|
| L0 still want it | nothing addresses save-context or desire decay | **open** |
| L1 matches photos | partial: creator content, buyer photos | **partly open** |
| L2 works for me | AI size-and-fit ~85% coverage, sub-2s; Fit Visualisation rolling out; "Try On Me" in development | crowded |
| L3 best choice | AI aimed at discovery and complete looks — expands the set, doesn't narrow a saved one | open |
| L4 worth the money | ruled out by the constraint | blocked |
| L5 ready to commit | attacked through logistics (M-Now), not product | partly open |

**The wishlist as a decision workspace is the clearest gap.** Everything Myntra is building points outward toward discovery.

### 12.2 Myntra already predicts fabric behaviour

Myntra does **not** hold lab-tested mechanical fabric metrics for third-party items (fragmented MSME supply chains). But its size-and-fit layer predicts stretch coefficient from text attributes, historical returns and computer vision — and surfaces it as size explainability: *"we recommend Large because this garment is rigid, zero-stretch denim and runs small at the waist."*

**Strategic reading: the prediction exists; only the expression is missing.** It surfaces as a size recommendation and never as *what will this feel like*. Our contribution is the expression layer, not the prediction layer. That is a far more credible claim and it de-risks the build.

### 12.3 Returns economics

- India fashion return rates 25–35%; fit and sizing cause roughly half
- Fully loaded apparel return ≈ $30/item — 50–66% of product price on a $45–55 item — and **only ~48% of returned stock resells at full price**. A return is a permanently impaired unit, not a refunded sale
- Online returns ~30% vs ~10% offline
- **Counterintuitive, for the risks slide:** a study across ~496,000 items found size-finder users slightly *more* likely to return, while each quarterly increase in use raised CLV ~7.5%. Resolving uncertainty **reallocates** returns rather than reducing them
- **Therefore:** return rate on wishlist-sourced orders is the guardrail; the honest headline metric is contribution margin per wishlist-adder, and the real diagnostic is the return-reason mix shifting from *didn't fit* toward *changed my mind*

### 12.4 Why the constraint exists

Myntra posted ₹6,043 crore FY25 revenue, EBITDA-positive since late 2023, with stated confidence in FY27 margin expansion. Nykaa Fashion GMV +37% YoY Q2 FY26; Meesho ~70M DAU; Amazon 28–32% GMV share. **Discounting is exactly the lever a margin-focused business won't pull. The no-money constraint is strategy, not a handicap.**

M-Now: 940+ pincodes, 30-minute delivery, scaling from ~10,000 styles toward 100,000+. Thirty-minute delivery makes buy-to-try structurally cheap — but **only 2 of 29 used it**, which is worth one interview probe.

Market share figures vary widely (~35–40% of organised online fashion in one source, 65–68% in another — different denominators). Quote the range and name the source.

### 12.5 Numbers to carry

₹6,043 cr FY25 · ~60–70M MAU · 25–35% fashion return rate · ~50% of returns fit-caused · ~48% of returns resell at full price · 30 min across 940+ pincodes · 85% catalogue size-and-fit coverage · fashion ecommerce converts at 1–2% vs 23–30% in store

---

## 13. Academic grounding

### 13.1 The construct

**Product uncertainty** (Dimoka, Hong & Pavlou, *MIS Quarterly* 2012) splits three ways: **description uncertainty** (identifying a product's characteristics), **performance uncertainty** (inferring future performance), **fit uncertainty** (matching characteristics to the buyer's needs).

| Construct | Our layer | Our finding |
|---|---|---|
| Description | L1 | 10 of 29 · 7 of 12 leaks |
| Fit | L2 | 6 of 29 · Myntra owns it |
| Seller uncertainty | S3 | **0 of 10** |

Description uncertainty arises from the seller's **inability** to convey the product through the interface — distinct from unawareness of quality, and from unwillingness (classic information asymmetry). **It is a representation problem, not a trust problem.** Our zero on seller authenticity reproduces that separation.

### 13.2 The tension to handle honestly

Hong & Pavlou found **fit uncertainty has a significantly stronger effect on returns** than quality uncertainty, and call it the most serious problem facing online markets. That is the opposite of our priority.

**Reconciliation — and it strengthens the case:** they measured *returns*; we measured *non-purchase*. Fit uncertainty is resolvable after buying, so it converts into returns. Description uncertainty can't be resolved without owning the item, so it converts into not buying at all.

> **The industry optimises for fit because the industry measures returns.** The conversion loss sits in the dimension nobody instruments.

Also: familiarity attenuates fit uncertainty but **not** description uncertainty — so Myntra's personalisation machinery (~90% of MAU) structurally cannot touch L1.

### 13.3 The result that supports the build

Need-for-Touch research on online fashion models the chain: information presentation → **haptic imagery** → perceived quality → purchase intention. Experiments find **verbal rather than pictorial information drives haptic imagery**, with an explicit recommendation to supply *textual* haptic information.

**Words beat pictures for conveying texture.** That is published evidence against more photography, zoom and AR — and for a sentence.

### 13.4 The measurement gap — our opening

The dominant solution literature is **Virtual Product Experience** (Jiang & Benbasat): richer, more interactive presentation. Their study measured two things — *actual product knowledge* and *perceived diagnosticity* (how helpful shoppers **believe** the site was).

**Almost the entire downstream literature kept the second and dropped the first.** A field optimising for perceived diagnosticity would never detect that partial answers convert worse than none. That is a plausible mechanism for why twenty years of richer product pages hasn't moved online conversion off 1–2%.

> The literature has been measuring whether shoppers *feel* helped. We measured whether they *decided*.

### 13.5 Caution on the AI wave

Early evidence on LLM-assisted shopping: it **assists rather than converts** — ChatGPT referrals under 1% of sessions with lower conversion, attributed to trust-and-verification behaviour. People get an AI answer and go check it elsewhere.

**Design consequence: any verdict must be verifiable in place**, showing which sources it read, or it recreates the leak.

### 13.6 What is not in the literature

Across the solution literature there is presentation, collaboration and assurance — but nothing that measures **representation accuracy as a property of a listing**, nothing that treats **terminating the search** as the design problem, and no use of **returns as an input** to reducing description uncertainty despite returns being the field's favourite outcome variable.

---

## 14. Fabric standards research

**The standard already exists.** GSM has a defined ASTM/ISO method. Durability via Martindale/Wyzenbeek. Pilling and colour fastness on 1–5 scales. OEKO-TEX and GOTS for safety and organic tracking.

**And the industry says it doesn't answer the question.** Supplier guidance states plainly that *GSM is a specification, not a quality indicator*, and that two fabrics at the same GSM behave completely differently in hand-feel, drape, opacity, durability and wash performance.

**Why fashion ecommerce omits specs anyway** — this is the best "why hasn't this been solved" available:
- information overload and cart abandonment
- higher specs ≠ luxury (premium silk is low GSM; cheap polyester is high)
- **batch variation across fragmented suppliers makes a stated figure a false-advertising exposure — staying vague is legal protection**
- testing costs unviable for fast-fashion seasonal inventory

Supplier-stated GSM is unreliable anyway (±10–15 tolerance standard; exaggeration common), so **self-declaration is not a viable input**.

**The size analogy argues against a new standard.** Size standards exist and failed so badly that Myntra had to build an AI size-and-fit layer. But the failure modes differ: size fails because the property is *relational*; fabric fails because the scale is *uninterpretable*. **Ours is the interpretability failure — a new measurement solves the part that isn't broken.**

**Our solution slips the liability constraint:** a relative comparison to the shopper's own garment is a prediction about experience, not a specification claim about the product.

---

## 15. The chosen solution

**Feels Like — comparative tactile descriptors anchored to a garment the shopper already owns.**

> *Heavier and stiffer than your grey tee, with no stretch at all.*

### 15.1 The derivation

1. Description uncertainty is the binding doubt — 7 of the 12 leaked episodes
2. Partial answers convert worse than none, so *more evidence makes it worse*
3. Verbal beats pictorial for tactile imagination
4. But a verbal fact with no referent ("180 GSM") triggers nothing
5. **∴ the only remaining construction is a verbal comparison to something the shopper has already touched**

Derived from the research rather than chosen and justified afterwards. It also explains why the alternatives fail: photos and AR are the wrong channel, spec tables are referent-free, reviews arrive as fragments.

### 15.2 Why a competitor can't copy it

The feature is trivial. **The reference set isn't.**

- **Structurally proprietary** — Ajio cannot see what you kept from Myntra. No budget buys it
- **Compounds** — a competitor shipping the identical feature starts every user at zero and delivers nothing on day one
- **Switching cost that isn't a discount** — leaving means leaving your calibration behind
- **Returns become the negative anchors** — the biggest cost line in Indian fashion becomes the asset

Returns must be *excluded* from the reference set as positive anchors — you never formed a stable tactile memory of something you sent back.

### 15.3 Alternatives considered and why they lost

| Option | Follows problem | Unique | Defensible |
|---|---|---|---|
| **Ask the Page** — doubt-scoped verdict engine over cross-SKU review inference | strong | medium | **weak** — RAG over reviews is a quarter's work and every marketplace has reviews |
| **Feels Like** — comparative tactile anchoring | strong | strong | **strong** |
| **Open Questions** — wishlist as resolvability-sorted queue of doubts | medium | strong | weak — but the best fit to the metric's wording |

Keep all three on the slide. Showing the trade-off is worth more than showing one idea.

**Ask the Page is Feels Like's supplier**, not its competitor — where the catalogue lacks attributes, derive them from the review corpus.

**Open Questions is version two** — Feels Like is the content, the wishlist is where it gets aimed.

### 15.4 Surface decision — product page, not wishlist

The doubt is item-specific and the evidence is item-specific. Item views vastly outnumber wishlist re-opens, so a PDP feature serves every doubt including those that never get saved. And 10 of 10 attempted something *on the product page* — that's where the behaviour already is.

**The wishlist's job is different:** carry the unresolved doubt forward (fixes H0.1 without taxing the save), sort by resolvability, and flag when new evidence changes a verdict.

For the deck: name the mismatch out loud — the metric is a wishlist metric but the drop-off is at Stage C, which happens on the item page. Following the evidence rather than the brief's wording is the stronger move.

### 15.5 Visualisation rule

**Difference encoding only — diverging horizontal bars, zero at the reference garment.** Never a normalised 0–100 scale (destroys the anchor: "80 units" is the same referent-free failure as "180 GSM"). **Never a radar chart** — three axes plus a shape is four things to weigh, which is a fragment generator.

The sentence is the answer. The chart is the evidence beneath it.

### 15.6 Success metrics

Not "users found it helpful" — that's perceived diagnosticity, the measure that let the field miss this for twenty years.

- **Share of doubts reaching *fully resolved*** — baseline 5 of 29
- **Same-day return to the item** — baseline 4 of 5 among resolved, 1 of 15 among partly
- **Purchase within 30 days**
- **Return rate on wishlist-sourced orders** (guardrail) and **return-reason mix**

### 15.7 Risks

- A confident wrong verdict is worse than nothing — abstention must be frequent and unembarrassed
- Depends on catalogue tactile attributes that may not exist per SKU → seed one category, derive from reviews where thin
- Conversion up *and* returns up is a plausible outcome (§12.3) — pre-empt it
- If the substitute people bought was on Myntra, this becomes a routing problem and Open Questions is the MVP instead

---

## 16. Deck structure

10 slides: 6 problem space, 4 solution space.

| # | Content |
|---|---|
| 1 | Category landscape + why now. Causal loop: uncertainty at the item has three exits. Why-now conditions with figures. |
| 2 | KPI tree (revenue → wishlist-sourced GMV → the metric → stages A–D) + wishlist capability grid. Unit-mismatch callout. |
| 3 | The AI discovery engine — how it works |
| 4 | Engine insights → segmentation + hypotheses |
| 5 | User research — survey, interviews, personas, JTBD |
| 6 | Problem framing canvas |
| 7–10 | Solution space |

**Slide 5 artefacts, ranked** — the slide holds four or five; the rest go in a hyperlinked appendix:
1. Terminal state × episode age *(the 30-day finding)*
2. Doubt × outcome cross-tab *(merge "which layer" with "revenue loss")*
3. Resolution quality funnel *(the mechanism)*
4. Three episode personas + JTBD
5. Method strip — base, exclusions, screening, interviews to come

Appendix: which stage with concentration-collapse annotation · workaround funnel · effort scatter · sufficiency with the inversion caveat · substitution split · social cross-cut · emotion by doubt · closed branches.

**Recurring judgement calls**
- Report disagreement rather than hiding it — if the survey contradicts the engine, say so
- Solvability under the no-money constraint is a *prioritisation* criterion, not a discovery. "The loudest barrier is the one we're constrained from solving, so we target the largest addressable one" is a strong line
- Calibrate claims to evidence — self-reported memory data corroborates directionally
- Name the demographic gap first rather than being asked

---

## 17. Status

| Part | Status |
|---|---|
| 1 · AI discovery engine | Spec exists (gather → analyse → hypothesise → Q/A). **Not built.** Needs the stage × channel × failure-point tagging taxonomy so it outputs counts per cell rather than prose |
| 2 · Metric decomposition | Done |
| 3 · User research | Survey fielded, 29 responses analysed. **Interviews not started** |
| 4 · Problem definition | Done — see §15.1 |
| 5 · MVP | Spec written (`context.md`). **Not built** |
| 6 · Success metrics | Defined — §15.6 |
| 7 · Risks | Defined — §15.7 |
| Deck | Structure decided, slides not built |
| Segment name | **OPEN** — see §4 |
| Dashboard corrections | **OPEN** — see §10, prompt written |

### Interviews — sampling warning

11 firm consents, 7 maybes, 10 declines. **Chase the maybes:** 5 of the 7 maybes bought elsewhere, against 3 of the 11 firm yeses. Recruiting only the easy yeses under-samples the group the whole argument rests on.

**Three questions, in order:**
1. **At the moment they chose something else — was the alternative on Myntra or off it?** On-platform means routing; off-platform means verification. This decides the MVP shape.
2. What exactly did the *partial* answer leave open?
3. How long after saving did they know they weren't buying it — and did they ever formally give up, or did it just stop mattering?

---

## 18. Files

| File | What it is |
|---|---|
| `context.md` | Prototype build spec for the Feels Like MVP |
| `claude-code-prompt.md` | Instructions to restructure the analysis dashboard around outcome |
| `responses-deidentified.json` | 41 raw responses; 29 qualified |
| `findings-digest.md` | Generated digest — **contains the two errors in §10** |
| `analysis.html` | Generated dashboard — **same errors, plus the structural flaw in §10.3** |
| `stuck-decider-survey-final.html` | Survey instrument with inline design rationale |
| `cross-cut-c-social-distribution.md` | Social-mode recoding of all 27 workaround blocks |
| `Grad_project_solution_5.pdf` | Original framework doc |
