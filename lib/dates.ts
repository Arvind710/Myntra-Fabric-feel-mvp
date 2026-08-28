/**
 * Dates, rendered.
 *
 * The seeded world is frozen at `EPOCH` (`data/epoch.ts`) and nothing under
 * `data/` or `lib/` may call `Date.now()` — eval E1 asserts that statically.
 * Formatting a stored ISO string is a different act from asking what time it
 * is, and it is the only date work these screens need: the orders list prints
 * the day a garment arrived, and the wishlist prints when one would.
 *
 * Fixed to `en-GB` and UTC rather than the viewer's locale, because a demo
 * given on a laptop set to another region must render the same words as the
 * rehearsal did.
 */

import { EPOCH } from "@/data/epoch";

const EPOCH_MS = Date.parse(EPOCH);

const LONG = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const SHORT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** `Tue, 5 Nov 2024` — the form the order list uses. */
export function longDate(iso: string): string {
  return LONG.format(new Date(Date.parse(iso)));
}

/** `28 Aug` — the form the delivery promise uses. */
export function shortDate(iso: string): string {
  return SHORT.format(new Date(Date.parse(iso)));
}

/** `days` after the epoch, as an ISO string. Delivery promises are forward. */
export function daysAfterEpoch(days: number): string {
  return new Date(EPOCH_MS + days * 86_400_000).toISOString();
}

/**
 * The date an exchange or return window closed, as Myntra prints it under a
 * delivered item: fourteen days after it arrived (`reference-capture.md` §17,
 * and the PDP's own *"Hassle free 14 days Return & Exchange"*).
 */
export const RETURN_WINDOW_DAYS = 14;

export function returnWindowClosed(orderedAt: string): string {
  return longDate(closesAt(orderedAt));
}

/**
 * Whether that window has actually shut, in the seeded world.
 *
 * A garment bought during the demo is delivered the same instant
 * (`AppStore.tsx` — the checkout is the only place in the artefact that
 * compresses time), so printing *"window closed on 10 Sep 2026"* under it would
 * be a date in the future described in the past tense. Myntra does print an
 * open window too, but no capture holds that line, and this project does not
 * invent copy. So the line is simply absent until it is true.
 */
export function isReturnWindowClosed(orderedAt: string): boolean {
  return Date.parse(closesAt(orderedAt)) <= EPOCH_MS;
}

function closesAt(orderedAt: string): string {
  return new Date(
    Date.parse(orderedAt) + RETURN_WINDOW_DAYS * 86_400_000,
  ).toISOString();
}

/** Tomorrow, in the seeded world — every delivery promise on every screen. */
export const DELIVERY_DATE = shortDate(daysAfterEpoch(1));

/* Two formatters rather than one: `en-GB` drops the comma after the weekday
   when there is no year in the pattern, and Myntra prints it. */
const WEEKDAY = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  timeZone: "UTC",
});

/**
 * `Fri, 28 Aug` — the same promise as `DELIVERY_DATE`, in the longer form the
 * size sheet and `Review Order` print (`reference-capture.md` §26–27).
 *
 * **It is the same day.** The PDP says *"Get it by Tomorrow"*, these two say the
 * date it falls on, and all three are one number computed once. The captured
 * `Review Order` says *"Delivery by 2 days"*; using that phrasing here would
 * put two different answers about one garment on two screens, which is the tell
 * the COD fee line was removed for (`edgecase.md` §9).
 */
export const DELIVERY_DAY = (() => {
  const day = new Date(Date.parse(daysAfterEpoch(1)));
  return `${WEEKDAY.format(day)}, ${SHORT.format(day)}`;
})();
