"use client";

import { useEffect, useRef } from "react";
import { COLOUR_TOKENS, TOKEN_GROUPS } from "@/lib/tokens";

/**
 * Values are read back off the document rather than imported, so what is shown
 * is what the browser actually resolved. A token that fails to load, or is
 * shadowed by something later in the cascade, is visible here instead of three
 * phases later.
 *
 * The read happens after paint and is written straight into the DOM, because
 * routing it through state would re-render the whole table to display facts
 * that cannot change.
 */
export function SpecimenClient() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;

    const style = getComputedStyle(document.documentElement);
    for (const token of COLOUR_TOKENS) {
      const slot = el.querySelector(`[data-value-for="${token.name}"]`);
      if (slot) {
        slot.textContent = style.getPropertyValue(`--${token.name}`).trim() || "—";
      }
    }

    const stack = el.querySelector("[data-resolved-font]");
    if (stack) stack.textContent = getComputedStyle(document.body).fontFamily;
  }, []);

  return (
    <div className="specimen" ref={root}>
      <header className="specimen-head">
        <p className="specimen-kicker">Dev only · removed at P7</p>
        <h1 className="specimen-title">Token specimen</h1>
        <p className="specimen-note">
          Every colour token, both type weights and the full grey ramp. Values
          are read from the live document. Source of truth is{" "}
          <code>app/tokens.css</code>; the manifest is <code>lib/tokens.ts</code>.
        </p>
      </header>

      <section className="specimen-section">
        <h2 className="specimen-h2">Type — Figtree</h2>
        <div className="specimen-type" data-testid="type-regular">
          <span className="specimen-label">Regular · 400</span>
          <p style={{ fontWeight: 400 }}>
            <span data-sample style={{ whiteSpace: "nowrap" }}>
              Feels Like — heavier than your Roadster jeans
            </span>
          </p>
        </div>
        <div className="specimen-type" data-testid="type-bold">
          <span className="specimen-label">Bold · 700</span>
          <p style={{ fontWeight: 700 }}>
            <span data-sample style={{ whiteSpace: "nowrap" }}>
              Feels Like — heavier than your Roadster jeans
            </span>
          </p>
        </div>
        <p className="specimen-note">
          Resolved stack:{" "}
          <span data-resolved-font data-testid="resolved-font-family" />
        </p>
      </section>

      {TOKEN_GROUPS.map((group) => (
        <section className="specimen-section" key={group}>
          <h2 className="specimen-h2">{group}</h2>
          <ul className="specimen-grid">
            {COLOUR_TOKENS.filter((t) => t.group === group).map((token) => (
              <li className="specimen-swatch" key={token.name} data-token={token.name}>
                <span
                  className="specimen-chip"
                  style={{ background: `var(--${token.name})` }}
                />
                <span className="specimen-meta">
                  <code className="specimen-name">--{token.name}</code>
                  <code
                    className="specimen-value"
                    data-value-for={token.name}
                    data-testid={`value-${token.name}`}
                  >
                    —
                  </code>
                  <span className="specimen-role">{token.role}</span>
                  {token.provenance === "reconstructed" && (
                    <span className="specimen-flag">reconstructed</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
