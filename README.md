# Fabric Match: know how it feels before you buy

**A Myntra prototype that tells shoppers how a garment's fabric compares with clothes they already bought and kept, so a wishlisted item stops waiting on one doubt.**

[Try the live prototype](https://myntra-fabric-mvp.vercel.app) · [Watch the 1-minute demo](https://myntra-fabric-mvp.vercel.app/demo.mp4)

[![Watch the 1-minute demo](Docs/demo/poster.jpg)](https://myntra-fabric-mvp.vercel.app/demo.mp4)

Concept prototype for a product case study. Not affiliated with Myntra.

## The problem

Shoppers save clothes to their wishlist and then don't buy, and the gap is an estimated INR 504 Cr a year. In user research, the doubt that most often stopped a purchase was fabric: how thick, how stretchy, how it would feel. Shoppers who had this doubt spent a median of 40 minutes across 2.9 sources trying to settle it, and 74% said they would have bought once the main doubt cleared. The search usually ends in tiredness, not an answer, and the sale goes to a competitor rather than coming back as a return.

## What Fabric Match does

- **On the wishlist**, each saved item gets one line comparing it with something the shopper owns: "20% lighter than your Levis."
- **On the product page**, a card sits under Myntra's size suggestion and uses the same layout: one sentence, plus *Why this feel?*
- **The sheet** shows weight, stretch and colour as bars zeroed on the shopper's own garment, with the evidence for each, such as 2% spandex against 1%.
- **Switching the comparison** to another owned garment, or to another family member's profile, recalculates the sentence instantly.
- **When the data is too thin**, it stays silent. If Myntra lists only "Cotton", no fabric claim is shown.
- **Every purchase becomes the next yardstick.** Jeans bought today are what tomorrow's jeans are compared against.

## How success would be measured at launch

| | Metric | Target |
|---|---|---|
| North Star | 30-day wishlist-to-purchase rate | est. ~6.7% relative lift |
| Product outcome | View-to-cart on items with a comparison, against a holdout | +2 pp |
| Guardrail | Quality-related returns | no more than +0.5 pp |
| Guardrail | Claim accuracy, checked against the garment | at least 90% |

## How it works

- `data/catalogue.generated.ts`: what Myntra publishes, fetched once and never edited.
- `data/fabric.ts`: what the feature predicts, authored and labelled as predictions.
- `lib/engine/`: the comparison engine, pure TypeScript with no React. It picks the anchor garment, computes the difference on each axis with a confidence, and decides whether a sentence is allowed at all.
- Every sentence is generated from those numbers. None are stored.
- Session state is seeded, so a page refresh returns to the same starting world.

## How it was tested

- 135 unit tests (engine, sentences, tokens, data) and Playwright end-to-end suites for the product page, the purchase loop, breadth and hardening.
- A coverage check confirms every render state the engine can produce is reachable from the seed data.

## Limits

- Fabric values are predicted from composition and construction, not measured. A launch would need measured data or a calibration study.
- One shopper's seeded wardrobe, Indian rupees, and a jeans-heavy catalogue.
- Survey and interview samples were small, so the targets above are estimates to test, not forecasts.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # typecheck, unit tests, then end-to-end tests
```

The demo video is recorded by a script. See [`Docs/demo.md`](Docs/demo.md).

## License

Code under the MIT License. Product images and catalogue data are Myntra's and are not covered by it. See [`LICENSE`](LICENSE) and [`SECURITY.md`](SECURITY.md).
