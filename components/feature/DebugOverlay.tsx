import type { AxisDelta, EngineResult } from "@/lib/engine/types";
import { AXIS_THRESHOLDS } from "@/lib/config";
import type { Product, ProfileId } from "@/data/types";
import { PROFILES } from "@/data/user";

/**
 * `?debug=1` — the instrument (`architectureplan.md` §14, `evals.md` §8).
 *
 * Built **during** P2 rather than after it, which is the whole point: retrofitting
 * this would mean debugging the comparison logic by reading source, across fifteen
 * products, under deadline.
 *
 * It shows what the engine did and why — the anchor it chose and on what grounds,
 * every axis with its delta and confidence, which axes reached the sentence, and
 * the gate's pass or fail reason. It is reachable only by typing the flag: nothing
 * links here, and P7 confirms it cannot be reached by tapping.
 *
 * Deliberately not styled as Myntra. This is a developer surface, and it should
 * be impossible to mistake for the product if it is ever left on.
 */
export function DebugOverlay({
  result,
  product,
  profileId,
  anchorOverride,
}: {
  result: EngineResult;
  product: Product;
  profileId: ProfileId;
  anchorOverride?: string;
}) {
  const used = new Set(result.axesUsed);

  return (
    <aside className="debug" data-testid="debug-overlay">
      <details open>
        <summary>
          <span className="debug-flag">?debug=1</span>
          <span className={`debug-state debug-state-${stateTone(result.state)}`}>
            {result.state}
          </span>
          <span className="debug-product">{product.id}</span>
        </summary>

        <p className="debug-sentence">{result.sentence ?? "— nothing renders —"}</p>
        <p className="debug-reason">{result.reason}</p>

        <h3>Anchor</h3>
        {result.anchor ? (
          <p className="debug-anchor">
            <strong>{result.anchor.label}</strong> — {result.trace.anchorReason}
            <br />
            memory {result.anchor.memoryScore.toFixed(1)} · similarity{" "}
            {formatSimilarity(result.anchor.similarity)} · {result.anchor.monthsAgo} months ago
            {result.anchor.timesBought > 1 ? ` · bought ${result.anchor.timesBought}×` : ""}
            {result.anchor.beyondHorizon ? " · beyond horizon" : ""}
          </p>
        ) : (
          <p className="debug-anchor">none — {result.trace.anchorReason || "no candidate"}</p>
        )}

        {result.candidates.length > 0 && (
          <table className="debug-table">
            <thead>
              <tr>
                <th>Switcher</th>
                <th>Memory</th>
                <th>Similarity</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {result.candidates.map((candidate) => (
                <tr
                  key={candidate.order.id}
                  className={
                    candidate.order.id === result.anchor?.order.id ? "debug-row-on" : undefined
                  }
                >
                  <td>{candidate.label}</td>
                  <td>{candidate.memoryScore.toFixed(1)}</td>
                  <td>{formatSimilarity(candidate.similarity)}</td>
                  <td>
                    <a
                      href={debugHref(product.id, profileId, candidate.order.id)}
                      className="debug-link"
                    >
                      {candidate.beyondHorizon ? "switch · stale" : "switch"}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <h3>Axes</h3>
        {result.deltas.length ? (
          <table className="debug-table">
            <thead>
              <tr>
                <th>Axis</th>
                <th>Viewed</th>
                <th>Anchor</th>
                <th>Delta</th>
                <th>Floor</th>
                <th>Score</th>
                <th>Confidence</th>
                <th>Provenance</th>
              </tr>
            </thead>
            <tbody>
              {[...result.deltas]
                .sort((a, b) => b.score - a.score)
                .map((delta) => (
                  <tr key={delta.axis} className={used.has(delta.axis) ? "debug-row-on" : undefined}>
                    <td>
                      {used.has(delta.axis) ? "▸ " : ""}
                      {delta.axis}
                    </td>
                    <td>{delta.viewedValue}</td>
                    <td>{delta.anchorValue}</td>
                    <td>{formatMagnitude(delta)}</td>
                    <td>{delta.clearsFloor ? "clears" : "below"}</td>
                    <td>{delta.score.toFixed(2)}</td>
                    <td>{delta.confidence}</td>
                    <td>{delta.provenance}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        ) : (
          <p className="debug-reason">no comparable axes</p>
        )}

        {result.colour && (
          <p className="debug-colour">
            <span className="debug-swatch" style={{ background: result.colour.anchorHex }} />
            <span className="debug-swatch" style={{ background: result.colour.viewedHex }} />
            ΔE {result.colour.deltaE} · {result.colour.mode} ·{" "}
            {result.colour.excluded
              ? `excluded (${result.colour.excluded})`
              : result.colour.clearsFloor
                ? `clears floor · ${result.colour.toneWords.join(" ")}`
                : "below floor"}
          </p>
        )}

        <h3>Gate</h3>
        <ul className="debug-gate">
          {result.trace.gate.length ? (
            result.trace.gate.map((condition) => (
              <li key={condition.name}>
                <span>{condition.pass ? "✅" : "❌"}</span> {condition.name} —{" "}
                <em>{condition.detail}</em>
              </li>
            ))
          ) : (
            <li>not reached — {result.reason}</li>
          )}
        </ul>

        {result.trace.warnings.length > 0 && (
          <ul className="debug-warnings">
            {result.trace.warnings.map((warning) => (
              <li key={warning}>⚠ {warning}</li>
            ))}
          </ul>
        )}

        <h3>Profile</h3>
        <p className="debug-profiles">
          {PROFILES.map((profile) => (
            <a
              key={profile.id}
              href={debugHref(product.id, profile.id, undefined)}
              className={profile.id === profileId ? "debug-link debug-link-on" : "debug-link"}
            >
              {profile.name}
            </a>
          ))}
          <span className="debug-reason">
            wardrobe {result.trace.wardrobeSize} · candidates {result.trace.candidateCount} ·
            usable axes {result.trace.usableAxes.length}
          </span>
        </p>
        {anchorOverride && (
          <p className="debug-reason">
            anchor forced to {anchorOverride} —{" "}
            <a href={debugHref(product.id, profileId, undefined)} className="debug-link">
              clear
            </a>
          </p>
        )}
      </details>
    </aside>
  );
}

function debugHref(productId: string, profileId: ProfileId, anchor: string | undefined): string {
  const query = new URLSearchParams({ debug: "1", profile: profileId });
  if (anchor) query.set("anchor", anchor);
  return `/p/${productId}?${query.toString()}`;
}

function stateTone(state: EngineResult["state"]): string {
  if (state.startsWith("VERDICT_")) return "verdict";
  if (state.startsWith("INVITE_")) return "invite";
  if (state === "OWNED") return "owned";
  return "silent";
}

function formatSimilarity(similarity: number | null): string {
  if (similarity === null) return "—";
  return Number.isFinite(similarity) ? similarity.toFixed(2) : "∞";
}

/** In the axis's own unit, so the numbers match the thresholds in lib/config.ts. */
function formatMagnitude(delta: AxisDelta): string {
  const sign = delta.magnitude > 0 ? "+" : "";
  const floor = AXIS_THRESHOLDS[delta.axis as keyof typeof AXIS_THRESHOLDS].floor;
  switch (delta.scale) {
    case "percent":
      return `${sign}${delta.magnitude.toFixed(1)}% / ${floor}%`;
    case "points":
      return `${sign}${delta.magnitude.toFixed(0)} pts / ${floor}`;
    case "steps":
      return `${sign}${delta.magnitude.toFixed(0)} step / ${floor}`;
    case "ratio":
      return `×${delta.magnitude.toFixed(2)} / ×${floor}`;
  }
}
