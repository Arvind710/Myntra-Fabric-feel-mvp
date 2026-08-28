"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { FeelsLike } from "@/components/feature/FeelsLike";
import { colourwaysOf, isOutOfStock, PRODUCTS, SHOPPABLE } from "@/data/products";
import { listingName } from "@/lib/listing";
import { suggestSize } from "@/lib/size";
import { SHIPPING_ADDRESS } from "@/data/user";
import { useBack } from "@/lib/useBack";
import { useStore } from "@/lib/store/AppStore";
import type { Product, ProfileId } from "@/data/types";
import { MiniCard } from "./MiniCard";
import { Reviews } from "./Reviews";
import { SizeRecommendation } from "./SizeRecommendation";
import { SizeSheet } from "./SizeSheet";
import { StudioStrip } from "./StudioStrip";
import { StyleThisLook } from "./StyleThisLook";
import {
  ArrowLeft,
  Bag,
  ChevronRight,
  CreditCard,
  Exchange,
  Heart,
  MegaDealStamp,
  MyntraMark,
  Pin,
  Search,
  SealChecked,
  SealOriginal,
  Share,
  Spin,
  Star,
  Wallet,
} from "./icons";

/**
 * The PDP — **the screen leadership will look at longest**
 * (`implementationplan.md` §6).
 *
 * Built as a **widget list in the captured order** (`reference-capture.md` §21),
 * top to bottom, one component per widget. That shape is not incidental: the
 * pitch is that Feels Like is *one new widget in an existing list*, and an
 * artefact whose own source reads as a list of widgets with one unfamiliar name
 * in it makes that argument before anyone says it out loud.
 *
 * The unfamiliar name is `<FeelsLike>`, and it sits in the size block between
 * `Select Size` and the chips — the exact slot Myntra's own size recommendation
 * occupies (`evals.md` §6.3). Everything above and below it is Myntra's.
 *
 * ### Why this is a client component
 *
 * The anchor switcher has to regenerate the sentence *in place*, with the sheet
 * still open — `edgecase.md` §5 calls the stale sentence the most likely defect
 * in this feature, and a round trip to the server would either close the sheet
 * or leave the old words on screen while the new ones arrive. So the engine runs
 * in the browser. It can: `lib/engine` is pure, imports no React and touches no
 * clock, which is exactly what makes it as cheap to run here as on the server.
 * The first render is still server-rendered, from the same function with the
 * same inputs, so the HTML that arrives already carries the verdict.
 */
export function Pdp({
  product,
  profileId,
  anchorOverride,
  debug = false,
  forceError = false,
}: {
  product: Product;
  profileId: ProfileId;
  anchorOverride?: string;
  debug?: boolean;
  forceError?: boolean;
}) {
  const [size, setSize] = useState<string | null>(null);
  const [slide, setSlide] = useState(0);
  /*
   * The profile lives here rather than inside either card, because **both**
   * cards switch it — Myntra's size sheet and our Feels Like sheet each carry
   * the control. Two copies of "who is this for" on one screen is precisely the
   * cross-profile bug `edgecase.md` §4.2 calls DEMO-CRITICAL, so there is one.
   */
  const [profile, setProfile] = useState<ProfileId>(profileId);
  /*
   * The wardrobe comes from the session, so Myntra's size card and ours are fed
   * by the same live order list — buy a pair of jeans during the demo and both
   * cards know about it on the next PDP (`edgecase.md` §8.3).
   */
  const { orders, bagCount, inBag, addToBag, startBuyNow, isWishlisted, toggleWishlist } =
    useStore();
  /*
   * The heart is the wishlist's heart, not a local boolean. P4 left it as a
   * mark because `/wishlist` did not exist; P5 built the screen, so the rule
   * runs the other way and it becomes a control (`architectureplan.md` §5).
   * Saving here shows up there, and the wishlist card's comparison line is
   * generated from the same engine this page just ran.
   */
  const wishlisted = isWishlisted(product.id);
  const suggested = suggestSize(product, orders, profile, PRODUCTS);
  const router = useRouter();
  /*
   * **The size sheet, and which button opened it.**
   *
   * This used to be an invented line — *"Please select a size"* — because
   * Myntra's own answer here is a bottom sheet, and inventing a screen is the
   * one thing this artefact does not do. `reference-capture.md` §26 captured
   * the sheet on 28 August, so it is built and the line is retired.
   *
   * `null` means closed. The value is the CTA the sheet should carry, which is
   * the only thing that differs between its two callers.
   */
  const [picker, setPicker] = useState<"DONE" | "Buy Now" | null>(null);
  const goBack = useBack();
  const bagged = inBag(product.id);
  const gone = isOutOfStock(product);

  /** Puts the viewed garment in the bag, attributed to the profile on screen. */
  const addCurrent = (chosen: string) => {
    addToBag({ productId: product.id, size: chosen, qty: 1, profileId: profile });
  };

  /**
   * Buy Now — **one garment, and the bag is not touched** (`edgecase.md` §11a).
   * It carries the profile the PDP is being shopped for, exactly as a bag line
   * does, because this is the second door into the wardrobe.
   */
  const buyCurrent = (chosen: string) => {
    startBuyNow({ productId: product.id, size: chosen, qty: 1, profileId: profile });
    router.push("/checkout/review");
  };

  /* Both buttons: act if there is a size, ask if there is not. The sheet never
     opens over a question that already has an answer. */
  const press = (cta: "DONE" | "Buy Now") => {
    if (!size) {
      setPicker(cta);
      return;
    }
    if (cta === "DONE") addCurrent(size);
    else buyCurrent(size);
  };

  const colourways = [product, ...colourwaysOf(product)];
  const bank = bankOffer(product.price);
  const similar = PRODUCTS.filter(
    (other) => other.category === product.category && other.id !== product.id,
  ).slice(0, 6);
  const alsoLike = SHOPPABLE.filter((other) => other.id !== product.id).slice(0, 4);

  return (
    <div className="pdp">
      {/* ── top bar · differs from home (`reference-capture.md` §21) ───── */}
      <header className="pdp-top">
        {/*
          Back to wherever the shopper came from — the wishlist, a listing, a
          search — not to home. This was a `Link` to `/`, and it was the one
          back arrow in the app that did not go back (`lib/useBack.ts`).
        */}
        <button
          type="button"
          className="pdp-top-back"
          aria-label="Back"
          onClick={goBack}
        >
          <ArrowLeft size={22} />
        </button>
        <Link href="/search" className="pdp-search" aria-label="Search">
          <MyntraMark size={22} />
          <span className="pdp-search-placeholder">Search in Myntra</span>
          <Search size={19} />
        </Link>
        <Link href="/wishlist" className="pdp-top-icon" aria-label="Wishlist">
          <Heart size={22} />
        </Link>
        <Link href="/bag" className="pdp-top-icon" aria-label="Bag">
          <Bag size={22} />
          {bagCount > 0 && (
            <span className="pdp-bag-count" data-testid="pdp-bag-count">
              {bagCount}
            </span>
          )}
        </Link>
      </header>

      {/* ── image gallery ──────────────────────────────────────────────── */}
      <section className="gallery">
        <div
          className="gallery-track"
          onScroll={(event) => {
            const el = event.currentTarget;
            setSlide(Math.round(el.scrollLeft / el.clientWidth));
          }}
        >
          {product.images.map((src, index) => (
            <div className="gallery-slide" key={src}>
              <Image
                src={src}
                alt=""
                width={390}
                height={520}
                sizes="390px"
                priority={index === 0}
              />
            </div>
          ))}
        </div>
        <span className="gallery-ribbon">Rising Star</span>
        <span className="gallery-rating">
          {product.rating.value.toFixed(1)}
          <Star size={12} />
          <span className="gallery-rating-rule" />
          {product.rating.count}
        </span>
      </section>
      <div className="gallery-progress" aria-hidden="true">
        <span
          className="gallery-progress-thumb"
          style={{
            width: `${100 / product.images.length}%`,
            transform: `translateX(${slide * 100}%)`,
          }}
        />
      </div>

      {/* ── three-button action row ────────────────────────────────────── */}
      {/*
        Three glyphs, one control. A 360° spin needs photography we do not have
        and sharing leaves the artefact, so both are marks — `architectureplan.md`
        §5 again, and these two were the last live-but-dead buttons on this page.
      */}
      <div className="action-row">
        <span className="action-btn action-btn-mark">
          <Spin size={20} />
        </span>
        <button
          type="button"
          className={wishlisted ? "action-btn action-btn-on" : "action-btn"}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={wishlisted}
          data-testid="pdp-wishlist"
          onClick={() => toggleWishlist(product.id)}
        >
          <Heart size={20} filled={wishlisted} />
        </button>
        <span className="action-btn action-btn-mark">
          <Share size={19} />
        </span>
      </div>

      {/* ── title · bold brand, regular name, same line ─────────────────── */}
      <h1 className="pdp-title">
        <b>{product.brand}</b> {listingName(product)}
      </h1>

      {/* ── price ──────────────────────────────────────────────────────── */}
      {/* MRP first and struck, then the price, then the pink flag — the order
          is Myntra's and it is the one thing on the row a shopper reads left to
          right (`reference-capture.md` §21). */}
      <div className="pdp-price">
        <span className="pdp-mrp">
          MRP <s>₹{product.mrp.toLocaleString("en-IN")}</s>
        </span>
        <span className="pdp-now">₹{product.price.toLocaleString("en-IN")}</span>
        <span className="pdp-off">{product.discountPct}% OFF!</span>
        <span className="pdp-brand-store">Brand Store</span>
      </div>

      {/* ── MEGA DEAL ──────────────────────────────────────────────────── */}
      <div className="deal">
        <div className="deal-head">
          <MegaDealStamp />
          <p className="deal-price">
            Get at <b>₹{bank.price.toLocaleString("en-IN")}</b>
          </p>
          <span className="deal-extra">Extra ₹{bank.saving} Off</span>
        </div>
        <div className="deal-foot">
          <span className="deal-with">
            With <CreditCard size={17} /> Bank Offer
          </span>
          <span className="deal-details">
            Details <ChevronRight size={15} />
          </span>
        </div>
      </div>

      {/* ── colour variants ────────────────────────────────────────────── */}
      <section className="pdp-block colour">
        <h2 className="pdp-h3">
          <b>Colour</b> {product.colourLabel}
        </h2>
        <div className="colour-strip">
          {colourways.map((variant) => (
            <Link
              key={variant.id}
              href={`/p/${variant.id}`}
              className={
                variant.id === product.id ? "colour-chip colour-chip-on" : "colour-chip"
              }
              aria-label={variant.colourLabel}
              aria-current={variant.id === product.id}
            >
              <Image src={variant.images[0]} alt="" width={60} height={78} sizes="60px" />
            </Link>
          ))}
        </div>
      </section>

      {/* ── size · and the one new widget ──────────────────────────────── */}
      <section className="pdp-block size" data-testid="size-block">
        <div className="size-head">
          <h2 className="pdp-h2">{size ? `Size: ${size}` : "Select Size"}</h2>
          <span className="size-chart">
            Size Chart <ChevronRight size={15} />
          </span>
        </div>

        <div className="size-chips">
          {product.sizes.map((option) => (
            <div className="size-slot" key={option.label}>
              <button
                type="button"
                className="size-chip"
                data-state={
                  !option.available ? "off" : option.label === size ? "on" : "free"
                }
                disabled={!option.available}
                aria-pressed={option.label === size}
                onClick={() => setSize(option.label === size ? null : option.label)}
              >
                {option.label}
              </button>
              <span className="size-note">
                {option.available && option.inventory === 1 ? "1 left" : ""}
              </span>
            </div>
          ))}
        </div>


        {/*
         * ★ The recommendation slot.
         *
         * **Below the chips**, which is where Myntra puts a *verdict* — the
         * `We Suggest Size XS` card in `reference-capture.md` §22 State B. The
         * upper slot, above the chips, is where it puts an *invitation* when it
         * has nothing to recommend.
         *
         * `architectureplan.md` §8.1 and `evals.md` §6.3 both say the upper one.
         * Arvind chose the lower one on 27 Aug, and the capture is on his side:
         * what we render is a verdict, and this is the slot a verdict lives in.
         * The upper slot's card is a prompt to go and do something, which ours
         * is not.
         *
         * It still renders **with or without a size selected** — fabric does not
         * vary by size (§8.1), and eval E3 asserts it. That is the one way this
         * placement departs from the capture, where the lower card only ever
         * appears beside a chosen chip.
         */}
        {/*
         * Myntra's card first, ours directly beneath it — the argument
         * `reference-capture.md` §23 asks the artefact to make on one screen.
         * Same slot, same shape, same wardrobe behind both; only the attribute
         * differs.
         */}
        {suggested && (
          <SizeRecommendation
            size={suggested.size}
            profileId={profile}
            onProfile={setProfile}
          />
        )}

        <FeelsLike
          product={product}
          profileId={profile}
          anchorOverride={anchorOverride}
          onProfile={setProfile}
          debug={debug}
          forceError={forceError}
        />
      </section>

      {/* ── the CTA pair · sticky until its own place in the page ───────── */}
      {gone ? (
        /*
         * Nothing left to sell, so nothing to press. `edgecase.md` §8.2 gives
         * the wishlist an out-of-stock card and `reference-capture.md` §15 gives
         * it its `OUT OF STOCK` band; this is the same fact reaching the same
         * garment's PDP. Drawing the CTA pair here and letting it ask for a size
         * that cannot be chosen would be the dead tap §5 forbids — the honest
         * form is the absence of the control.
         */
        <div className="cta">
          <span className="cta-gone" data-testid="pdp-out-of-stock">
            OUT OF STOCK
          </span>
        </div>
      ) : (
      <div className="cta">
        <button
          type="button"
          className="cta-buy"
          data-testid="buy-now"
          onClick={() => press("Buy Now")}
        >
          <Bag size={18} /> Buy Now
        </button>
        {bagged ? (
          <Link href="/bag" className="cta-add" data-testid="go-to-bag">
            <Bag size={18} /> Go to Bag
          </Link>
        ) : (
          <button
            type="button"
            className="cta-add"
            data-testid="add-to-bag"
            onClick={() => press("DONE")}
          >
            <Bag size={18} /> Add to Bag
          </button>
        )}
      </div>
      )}

      {picker && (
        <SizeSheet
          product={product}
          size={size}
          cta={picker}
          onSize={setSize}
          onConfirm={() => {
            /* `DONE` adds — one tap, not two. You pressed Add to Bag, you were
               asked one question, and the thing you asked for happens
               (`edgecase.md` §11a, confirmed by Arvind 28 Aug). */
            if (!size) return;
            setPicker(null);
            if (picker === "DONE") addCurrent(size);
            else buyCurrent(size);
          }}
          onClose={() => setPicker(null)}
        />
      )}

      {/* ── delivery & services ────────────────────────────────────────── */}
      <section className="pdp-block">
        <h2 className="pdp-h2">Delivery &amp; Services</h2>
        <div className="address">
          <Pin size={17} />
          <span className="address-who">
            {/* From `data/user.ts` like every other surface — this was the one
                screen with the address typed into it, which is how a person's
                address ends up different on one screen out of five. */}
            <b>{SHIPPING_ADDRESS.name}</b> - {SHIPPING_ADDRESS.line}
          </span>
          <span className="address-change">Change</span>
        </div>
        {/* No delivery promise on a garment nobody can buy. A `Get it by
            Tomorrow` an inch under `OUT OF STOCK` is two lines on one screen
            that contradict each other — the same reason the COD row lost its
            fee line in P4. */}
        {!gone && (
        <div className="express">
          <span className="express-tick" aria-hidden="true">
            ✓
          </span>
          <span className="express-body">
            <span className="express-mark">
              EXPRESS<sup>+</sup>
            </span>
            <b>Get it by Tomorrow</b>
          </span>
          <span className="express-price">
            <s>MRP ₹{product.mrp.toLocaleString("en-IN")}</s>
            <b>
              ₹{product.price.toLocaleString("en-IN")}{" "}
              <em>({product.discountPct}% OFF)</em>
            </b>
          </span>
        </div>
        )}
        <div className="service">
          <Wallet size={26} />
          <span>
            <b>Pay on Delivery is available</b>
            <i>₹10 additional fee applicable</i>
          </span>
        </div>
        <div className="service">
          <Exchange size={26} />
          <span>
            <b>Hassle free 14 days Return &amp; Exchange</b>
          </span>
        </div>
      </section>

      {/* ── seller ─────────────────────────────────────────────────────── */}
      <div className="pdp-row-link seller" data-inert="true">
        <span>
          Seller: <b>{product.brand.toUpperCase()}</b>
        </span>
        <ChevronRight size={16} />
      </div>

      {/* ── the three content groups, in one bordered card ──────────────── */}
      <div className="details" data-testid="content-groups">
        {product.contentGroups.map((group) => (
          <section className="details-group" key={group.title}>
            <h2 className="pdp-h2">{group.title}</h2>
            {group.bullets.map((bullet) => (
              <p className="details-line" key={bullet}>
                {bullet}
              </p>
            ))}
          </section>
        ))}
      </div>

      {/* ── trust badges ───────────────────────────────────────────────── */}
      <div className="badges">
        <span className="badge">
          <SealOriginal />
          Genuine
          <br />
          Product
        </span>
        <span className="badge">
          <SealChecked />
          Quality
          <br />
          Checked
        </span>
      </div>

      {/* ── returns ────────────────────────────────────────────────────── */}
      <section className="pdp-block">
        <h2 className="pdp-h2">Easy 14 days returns and exchanges</h2>
        <p className="pdp-note">
          Choose to return or exchange for a different size (if available) within 14 days.
        </p>
      </section>

      {/* ── recirculation ──────────────────────────────────────────────── */}
      {similar.length > 0 && (
        <section className="pdp-block strip-block">
          <h2 className="pdp-h2">Similar Products</h2>
          <div className="strip">
            {similar.map((other) => (
              <MiniCard product={other} key={other.id} />
            ))}
          </div>
        </section>
      )}

      <Reviews product={product} />

      <StyleThisLook product={product} />

      <StudioStrip product={product} />

      {/* `More Information`, not `Product Details` — that heading belongs to the
          content-group card above, and using it twice was a fidelity slip
          (`reference-capture.md` §21, IMG_0584). */}
      <section className="pdp-block">
        <h2 className="pdp-h2">More Information</h2>
        <p className="pdp-note">Product Code: {product.styleId}</p>
        <div className="pdp-row-link" data-inert="true">
          <span>View More</span>
          <ChevronRight size={16} />
        </div>
      </section>

      <section className="pdp-block strip-block">
        <h2 className="pdp-h2">Products you may like</h2>
        <div className="tabs">
          <span className="tab tab-on">All</span>
          <span className="tab">Similar</span>
          <span className="tab">Your Next Favourites</span>
        </div>
        <div className="grid">
          {alsoLike.map((other) => (
            <MiniCard product={other} key={other.id} />
          ))}
        </div>
      </section>
    </div>
  );
}

/**
 * The bank offer on the MEGA DEAL card.
 *
 * Derived from the listed price rather than authored per product, so it can
 * never contradict the price beside it — the commonest tell in a mock is two
 * numbers on one card that do not agree.
 */
export function bankOffer(price: number): { price: number; saving: number } {
  const saving = Math.round((price * 0.075) / 10) * 10;
  return { price: price - saving, saving };
}
