/**
 * The wardrobe — a realistic Indian shopper's order history.
 *
 * Every date is an offset from EPOCH, never from `Date.now()` (`edgecase.md` §9).
 * Every state `evals.md` §5.4 requires is present, and the coverage script
 * proves it: *if a state is unreachable, the catalogue is wrong, not the eval.*
 *
 * The wardrobe is a **selector over this list**, not a table
 * (`architectureplan.md` §6.4). Returns, cancellations, in-transit orders,
 * other people's purchases and the beard trimmer all fall out by construction —
 * there is no code path that could accidentally offer a returned garment as a
 * positive anchor, because the exclusion lives in the shape of the data rather
 * than in a check someone might forget to write.
 */

import { daysBeforeEpoch, monthsBeforeEpoch } from "./epoch";
import type { Order } from "./types";

export const ORDERS: Order[] = [
  // ── The anchor, bought twice ────────────────────────────────────────────
  // Repeat purchase is the strongest memory signal there is (`context.md` §3),
  // and it is worth saying out loud: "the jeans you've bought twice."
  {
    id: "o-001",
    productId: "jeans-levis-511",
    size: "32",
    orderedAt: monthsBeforeEpoch(14),
    status: "delivered",
    purchasedFor: "aryaan",
    reviewed: true,
    repeatPurchase: true,
  },
  {
    id: "o-002",
    productId: "jeans-levis-511",
    size: "32",
    orderedAt: monthsBeforeEpoch(4),
    status: "delivered",
    purchasedFor: "aryaan",
    reviewed: false,
    repeatPurchase: true,
  },

  // ── The knit-tee anchor. Reviewed, which is a real observable state in the
  //    app's own order list (`reference-capture.md` §17) and one of the four
  //    memory-strength signals.
  {
    id: "o-003",
    productId: "tshirt-hrx-logo-navy",
    size: "M",
    orderedAt: monthsBeforeEpoch(6),
    status: "delivered",
    purchasedFor: "aryaan",
    reviewed: true,
    repeatPurchase: false,
  },

  // ── The cross-type anchor. Delivered as a replacement — Myntra treats that as
  //    a distinct status, and it is anchor-eligible because he held it.
  {
    id: "o-004",
    productId: "sweatshirt-hrx-hooded",
    size: "L",
    orderedAt: monthsBeforeEpoch(9),
    status: "delivered-replacement",
    purchasedFor: "aryaan",
    reviewed: false,
    repeatPurchase: false,
  },

  // ── The shirting anchor.
  {
    id: "o-005",
    productId: "shirt-arrow-manhattan",
    size: "40",
    orderedAt: monthsBeforeEpoch(8),
    status: "delivered",
    purchasedFor: "aryaan",
    reviewed: false,
    repeatPurchase: false,
  },

  // ── The return. Visible in Orders, structurally absent from the wardrobe.
  //    You never formed a stable tactile memory of something you sent back
  //    (`problemstatement.md` §15.2). Golden case A2.
  {
    id: "o-006",
    productId: "jeans-hrx-skinny",
    size: "32",
    orderedAt: monthsBeforeEpoch(11),
    status: "refund-credited",
    purchasedFor: "aryaan",
    reviewed: false,
    repeatPurchase: false,
  },

  // ── Cancelled: never arrived. Golden case A3.
  {
    id: "o-007",
    productId: "trackpants-adidas",
    size: "M",
    orderedAt: monthsBeforeEpoch(2),
    status: "cancelled",
    purchasedFor: "aryaan",
    reviewed: false,
    repeatPurchase: false,
  },

  // ── In transit: not yet held, so not yet a referent. Golden case A4.
  //    It is also the hoodie, so viewing the hoodie has to fall through to the
  //    sweatshirt as a cross-type anchor — A4 and A13 in one tap.
  {
    id: "o-008",
    productId: "hoodie-puma",
    size: "L",
    orderedAt: daysBeforeEpoch(6),
    status: "in-transit",
    purchasedFor: "aryaan",
    reviewed: false,
    repeatPurchase: false,
  },

  // ── Beyond MEMORY_HORIZON_MONTHS at 26 months. Excluded from default anchor
  //    selection, still offered in the switcher with its date. Golden case A12.
  {
    id: "o-009",
    productId: "jeans-flying-machine",
    size: "32",
    orderedAt: monthsBeforeEpoch(26),
    status: "delivered",
    purchasedFor: "aryaan",
    reviewed: true,
    repeatPurchase: false,
  },

  // ── Somebody else's garment. Golden case A5, and the DEMO-CRITICAL one.
  {
    id: "o-010",
    productId: "kurta-libas-cotton",
    size: "L",
    orderedAt: monthsBeforeEpoch(7),
    status: "delivered",
    purchasedFor: "amma",
    reviewed: false,
    repeatPurchase: false,
  },

  // ── Not a garment. The real order history has these, and the engine must not
  //    see it at all — not filtered at the last step, absent from the selector
  //    (`edgecase.md` §4.3). Golden case A6.
  {
    id: "o-011",
    productId: "trimmer-philips",
    size: "Onesize",
    orderedAt: monthsBeforeEpoch(3),
    status: "delivered",
    purchasedFor: "aryaan",
    reviewed: false,
    repeatPurchase: false,
  },
];
