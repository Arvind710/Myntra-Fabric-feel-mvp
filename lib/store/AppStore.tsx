"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { daysBeforeEpoch } from "@/data/epoch";
import { ORDERS } from "@/data/orders";
import { WISHLIST } from "@/data/wishlist";
import { DEFAULT_PROFILE_ID } from "@/data/user";
import type { Order, ProductId, ProfileId, Size } from "@/data/types";

/**
 * The session — bag, wishlist, and the orders placed during the demo.
 *
 * **This is where the loop closes** (`edgecase.md` §8.3). Buying a garment
 * appends an order; the wardrobe selector is a selector over `orders`, so the
 * garment becomes an anchor on the next PDP without a single line of code
 * knowing that a purchase just happened. The compounding argument — *every
 * order makes the next comparison better* — is demonstrated rather than
 * asserted, and it is demonstrated by doing nothing special.
 *
 * ### Three deliberate properties
 *
 * **In memory, not in storage.** A refresh resets to the seeded baseline, which
 * is what `implementationplan.md` §9 asks for: the rehearsed path starts from
 * the same world every time, and a stray purchase from an earlier run cannot
 * change a sentence in the room. It also means the server's first paint and the
 * client's first render see identical state, so there is no hydration seam.
 *
 * **No clock, no randomness.** A placed order is dated at `EPOCH` — today, in
 * the seeded world — and numbered from a counter. `data/epoch.ts` explains why
 * nothing here may call `Date.now()`, and eval E1 asserts it statically. The
 * store is UI rather than data, but a demo order carrying a real timestamp
 * would drift against the seeded ones and that is the exact failure the epoch
 * exists to prevent.
 *
 * **A purchase carries the profile it was made under.** `purchasedFor` is the
 * DEMO-CRITICAL attribution filter (`edgecase.md` §4.2). If the bag dropped it
 * and defaulted to the account holder, buying a kurta while shopping for Amma
 * would put it in Aryaan's wardrobe — the single most embarrassing output this
 * feature could produce, reintroduced through the checkout rather than through
 * the engine.
 */

export interface BagLine {
  productId: ProductId;
  size: Size;
  qty: number;
  /** Who the PDP was being shopped for when this went in the bag. */
  profileId: ProfileId;
}

interface AppStore {
  bag: BagLine[];
  /**
   * The garment being bought *now* — one line, and **never in the bag**.
   *
   * `reference-capture.md` §27 settles it: the captured bag badge reads 6
   * throughout the Buy Now path and `Review Order` shows one garment. Before
   * this existed, Buy Now appended to the bag and jumped to the address step,
   * so a shopper who tapped it on a ₹679 pair of jeans with a tee already in
   * the bag placed an order for both — and never saw a screen that said so.
   */
  buyNow: BagLine | null;
  wishlist: ProductId[];
  /** Orders placed in this session, newest first. */
  placed: Order[];
  /** The seeded wardrobe plus this session's purchases. The engine's input. */
  orders: Order[];
  bagCount: number;
  inBag: (productId: ProductId) => boolean;
  isWishlisted: (productId: ProductId) => boolean;
  addToBag: (line: BagLine) => void;
  removeFromBag: (productId: ProductId, size: Size) => void;
  setQty: (productId: ProductId, size: Size, qty: number) => void;
  toggleWishlist: (productId: ProductId) => void;
  /** Empties the bag into the wardrobe. Returns the new order's id. */
  placeOrder: () => string;
  /** Starts a single-item purchase. Overwrites any earlier one; the bag is
   *  not touched, now or when the order is placed. */
  startBuyNow: (line: BagLine) => void;
  /** Places the Buy Now line as a one-line order. Returns the new order's id,
   *  or `null` if there is nothing to buy — which is what a refresh leaves. */
  placeBuyNow: () => string | null;
  findOrder: (orderId: string) => Order[] | undefined;
}

const StoreContext = createContext<AppStore | null>(null);

/**
 * A placed purchase lands as **`delivered`**, not `in-transit`.
 *
 * Realism would say in-transit, and `data/types.ts` is explicit that an
 * in-transit order is not anchor-eligible because you have not held it yet.
 * But `edgecase.md` §8.3 requires the bought item to become an anchor
 * *immediately* — that is the whole point of demonstrating the loop, and a
 * demo that says "come back in three days" demonstrates nothing. So the
 * checkout compresses delivery, and it is the only place in the artefact that
 * does.
 */
const DEMO_PURCHASE_STATUS = "delivered" as const;

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [bag, setBag] = useState<BagLine[]>([]);
  /* Seeded, not empty (`data/wishlist.ts`). An empty wishlist demonstrates
     nothing, and the Tier-1 wishlist variant has nothing to render beside. */
  const [wishlist, setWishlist] = useState<ProductId[]>(WISHLIST);
  const [placed, setPlaced] = useState<Order[]>([]);
  const [sequence, setSequence] = useState(1);
  const [buyNow, setBuyNow] = useState<BagLine | null>(null);

  const addToBag = useCallback((line: BagLine) => {
    setBag((lines) => {
      const at = lines.findIndex(
        (existing) =>
          existing.productId === line.productId && existing.size === line.size,
      );
      if (at === -1) return [...lines, line];
      const next = [...lines];
      next[at] = { ...next[at], qty: next[at].qty + line.qty };
      return next;
    });
  }, []);

  const removeFromBag = useCallback((productId: ProductId, size: Size) => {
    setBag((lines) =>
      lines.filter(
        (line) => !(line.productId === productId && line.size === size),
      ),
    );
  }, []);

  const setQty = useCallback(
    (productId: ProductId, size: Size, qty: number) => {
      setBag((lines) =>
        lines.flatMap((line) =>
          line.productId === productId && line.size === size
            ? qty < 1
              ? []
              : [{ ...line, qty }]
            : [line],
        ),
      );
    },
    [],
  );

  const toggleWishlist = useCallback((productId: ProductId) => {
    setWishlist((ids) =>
      ids.includes(productId)
        ? ids.filter((id) => id !== productId)
        : [...ids, productId],
    );
  }, []);

  const placeOrder = useCallback(() => {
    const orderId = `o-live-${sequence}`;
    setPlaced((existing) => [...bag.map(toOrder(orderId)), ...existing]);
    setSequence((n) => n + 1);
    setBag([]);
    return orderId;
  }, [bag, sequence]);

  const startBuyNow = useCallback((line: BagLine) => setBuyNow(line), []);

  /*
   * The same order-building as the bag, on one line, and **`setBag` is not
   * called**. That absence is the whole feature: `edgecase.md` §11a's first row
   * is that the bag is untouched, and the way to make it untouched is to have
   * no code here that could touch it.
   */
  const placeBuyNow = useCallback(() => {
    if (!buyNow) return null;
    const orderId = `o-live-${sequence}`;
    setPlaced((existing) => [...[buyNow].map(toOrder(orderId)), ...existing]);
    setSequence((n) => n + 1);
    setBuyNow(null);
    return orderId;
  }, [buyNow, sequence]);

  const value = useMemo<AppStore>(() => {
    const orders = [...ORDERS, ...placed];
    return {
      bag,
      buyNow,
      wishlist,
      placed,
      orders,
      bagCount: bag.reduce((total, line) => total + line.qty, 0),
      inBag: (productId) => bag.some((line) => line.productId === productId),
      isWishlisted: (productId) => wishlist.includes(productId),
      addToBag,
      removeFromBag,
      setQty,
      toggleWishlist,
      placeOrder,
      startBuyNow,
      placeBuyNow,
      findOrder: (orderId) => {
        const lines = placed.filter((order) => order.id.startsWith(`${orderId}-`));
        return lines.length > 0 ? lines : undefined;
      },
    };
  }, [
    bag,
    buyNow,
    wishlist,
    placed,
    addToBag,
    removeFromBag,
    setQty,
    toggleWishlist,
    placeOrder,
    startBuyNow,
    placeBuyNow,
  ]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

/**
 * The store, or the seeded baseline if there is no provider above.
 *
 * The fallback is not defensive padding: it keeps every component that reads
 * the wardrobe renderable in a unit test and in the server pass without a
 * provider, and it fails in exactly the right direction — the seeded world,
 * never an empty one.
 */
export function useStore(): AppStore {
  const store = useContext(StoreContext);
  return store ?? BASELINE;
}

/** The engine's input: the seeded wardrobe plus anything bought since. */
export function useOrders(): Order[] {
  return useStore().orders;
}

/**
 * One bag line into one order line, for both purchase paths.
 *
 * It exists so that a Buy Now order and a bag order cannot differ in how they
 * are attributed. `purchasedFor` is the DEMO-CRITICAL filter, and Buy Now is a
 * second door into the wardrobe — a second copy of this mapping is how one door
 * ends up defaulting to the account holder.
 */
function toOrder(orderId: string) {
  const orderedAt = daysBeforeEpoch(0);
  return (line: BagLine, index: number): Order => ({
    id: `${orderId}-${index + 1}`,
    productId: line.productId,
    size: line.size,
    orderedAt,
    status: DEMO_PURCHASE_STATUS,
    purchasedFor: line.profileId,
    reviewed: false,
    // A repeat only if this shopper already owns one. Read off the seeded
    // wardrobe rather than guessed, so the "you've bought twice" sentence stays
    // true after a demo purchase.
    repeatPurchase: ORDERS.some(
      (order) =>
        order.productId === line.productId &&
        order.purchasedFor === line.profileId,
    ),
  });
}

const noop = () => {};

const BASELINE: AppStore = {
  bag: [],
  buyNow: null,
  wishlist: WISHLIST,
  placed: [],
  orders: ORDERS,
  bagCount: 0,
  inBag: () => false,
  isWishlisted: (productId) => WISHLIST.includes(productId),
  addToBag: noop,
  removeFromBag: noop,
  setQty: noop,
  toggleWishlist: noop,
  placeOrder: () => `o-live-1`,
  startBuyNow: noop,
  placeBuyNow: () => null,
  findOrder: () => undefined,
};

export { DEFAULT_PROFILE_ID };
