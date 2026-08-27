/**
 * Every date in the seeded world is an offset from one fixed instant.
 *
 * `edgecase.md` §9, DEMO-CRITICAL: *"Opened cold a week later — identical to
 * opening it now. Nothing expires, no dates drift into nonsense."* If order
 * dates came from `Date.now()`, a demo rehearsed in August and given in
 * September would quietly change its own sentences: "the jeans you bought in
 * April" becomes five months ago instead of four, an order slides past
 * MEMORY_HORIZON_MONTHS, and an anchor the rehearsal relied on disappears.
 *
 * So: `Date.now()` appears nowhere under data/ or lib/, and eval E1 asserts it
 * statically rather than trusting anyone to remember.
 */

/** The instant the demo world is frozen at — the day P1 was built. */
export const EPOCH = "2026-08-27T00:00:00.000Z";

const EPOCH_MS = Date.parse(EPOCH);

if (Number.isNaN(EPOCH_MS)) {
  throw new Error(`EPOCH is not a valid date: ${EPOCH}`);
}

/** ISO timestamp `days` before the epoch. */
export function daysBeforeEpoch(days: number): string {
  return new Date(EPOCH_MS - days * 86_400_000).toISOString();
}

/**
 * ISO timestamp `months` before the epoch, calendar-correct — 6 months before
 * 27 August is 27 February, not 180 days earlier. Day-of-month is clamped so
 * "one month before 31 March" lands on 28 February rather than rolling into
 * March, which is what the naive `setMonth` does.
 */
export function monthsBeforeEpoch(months: number): string {
  const epoch = new Date(EPOCH_MS);
  const target = new Date(
    Date.UTC(
      epoch.getUTCFullYear(),
      epoch.getUTCMonth() - months,
      1,
      epoch.getUTCHours(),
      epoch.getUTCMinutes(),
      epoch.getUTCSeconds(),
    ),
  );
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(epoch.getUTCDate(), lastDay));
  return target.toISOString();
}

/** Whole months between an ISO date and the epoch. The engine's clock. */
export function monthsSinceEpoch(iso: string): number {
  const then = new Date(Date.parse(iso));
  const epoch = new Date(EPOCH_MS);
  const months =
    (epoch.getUTCFullYear() - then.getUTCFullYear()) * 12 +
    (epoch.getUTCMonth() - then.getUTCMonth());
  return epoch.getUTCDate() < then.getUTCDate() ? months - 1 : months;
}
