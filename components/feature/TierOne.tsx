"use client";

import { monthOf } from "@/lib/engine";
import { headline } from "@/lib/tier2";
import type { EngineResult } from "@/lib/engine/types";
import { Hanger, Sparkle } from "@/components/pdp/icons";

/**
 * Tier 1 — the comparison line (`architectureplan.md` §8.1).
 *
 * It sits between `Select Size` and the size chips, which is the slot Myntra's
 * own size recommendation occupies, and it borrows that card's anatomy exactly:
 * the verdict in indigo bold on the left, a lavender pill on the right, a grey
 * sub-line beneath.
 *
 * **Violet, never pink.** Myntra reserves indigo and lavender for AI-derived
 * personalisation and pink for commerce (`reference-capture.md` §22). A pink
 * card here would read as a promotion, which is the one thing a prediction must
 * not look like.
 *
 * Three shapes, one component, because they are one widget in three states:
 *
 * | state | shape |
 * |---|---|
 * | `VERDICT_*` | the card above, with the pill that opens Tier 2 |
 * | `OWNED` | the same card with no pill — there is nothing to explain |
 * | `INVITE_*` | the lavender invitation, styled as `Try Size Finder` is |
 *
 * `SILENT` never reaches here. The feature renders **nothing at all** — not an
 * empty card, not a spacer — so the size block is indistinguishable from a stock
 * Myntra PDP (`edgecase.md` §9).
 */
export function TierOne({
  result,
  onExplain,
}: {
  result: EngineResult;
  onExplain: () => void;
}) {
  if (result.state === "SILENT" || !result.sentence) return null;

  if (result.state.startsWith("INVITE_")) {
    return (
      <div className="tier1" data-testid="tier1" data-state={result.state}>
        <div className="tier1-invite">
          <Hanger size={21} />
          <p className="tier1-invite-copy" data-testid="engine-sentence">
            {result.sentence}
          </p>
          <button type="button" className="tier1-invite-btn" onClick={onExplain}>
            Tag Purchases
          </button>
        </div>
      </div>
    );
  }

  const owned = result.state === "OWNED";
  const anchor = result.anchor;

  return (
    <div className="tier1" data-testid="tier1" data-state={result.state}>
      <div className="tier1-card">
        {/*
          The two-line form, not the full sentence (`edgecase.md` §6.4). The
          full one is what Tier 2 opens with — see `headline()` for why the
          collapse is unconditional.
        */}
        <p className="tier1-sentence" data-testid="engine-sentence">
          {headline(result)}
        </p>
        {owned ? null : (
          <button
            type="button"
            className="tier1-pill"
            onClick={onExplain}
            data-testid="why-this-feel"
          >
            <Sparkle size={15} /> Why this feel?
          </button>
        )}
      </div>
      {anchor && !owned ? (
        <p className="tier1-sub">
          {/*
            The sub-line stopped naming the anchor when Tier 1's line started
            doing it two lines above (`edgecase.md` §6.4). What it carries now is
            the one thing the collapsed line drops — **the date** — which is what
            makes the claim checkable against the shopper's own order history,
            and on a repeat purchase is the only place a date appears at all.
          */}
          Compared with the one you bought in {monthOf(anchor.order.orderedAt)}
          {result.showSwitcher ? (
            <>
              {" · "}
              <button type="button" className="tier1-change" onClick={onExplain}>
                Change
              </button>
            </>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}
