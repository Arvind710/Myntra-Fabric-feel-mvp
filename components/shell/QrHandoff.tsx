"use client";

import { useState } from "react";
import { QR_PATH, QR_URL, QR_VIEWBOX } from "./qr-code";

/**
 * The QR beside the frame — `architectureplan.md` §12's open item, settled at
 * P7 (`implementationplan.md` §12).
 *
 * It exists for the reader nobody is standing next to: the link travels in a
 * deck, and somebody opens it on a 27-inch monitor. This is a phone app judged
 * on fidelity to a phone app, and assessing it inside a 390px frame on a
 * desktop is assessing it in the wrong medium. The code is the bridge to the
 * right one.
 *
 * Three things follow from that, and each is a decision rather than a detail:
 *
 * **Closed by default, and it is a labelled pill when closed.** A bare QR on
 * screen is an instruction to take your phone out, and during the presentation
 * that is the room looking down instead of at the phone being driven. A pill
 * reading *Open on your phone* is discoverable without being an instruction,
 * and it says why — which a bare code never does. A refresh returns to the
 * quiet state, which matters because refreshing is how the demo resets itself.
 *
 * **Small.** 148px of box, 116px of actual code — about 3cm on a laptop, which
 * reads at arm's length: someone holding their own phone up to their own
 * monitor. The size that lets a whole room scan from their seats is roughly
 * twice that, and at twice that it is two-thirds the width of the phone and
 * competing with it.
 *
 * **Never under 640px.** There is no ground to put it on, and offering to open
 * a link on a phone, on that phone, is the kind of detail people notice.
 */
export function QrHandoff() {
  const [open, setOpen] = useState(false);
  const label = QR_URL.replace(/^https:\/\//, "");

  return (
    <div className="qr-handoff" data-testid="qr-handoff">
      <button
        type="button"
        className="qr-toggle"
        data-testid="qr-toggle"
        aria-expanded={open}
        onClick={() => setOpen((was) => !was)}
      >
        <QrGlyph />
        <span>{open ? "Hide" : "Open on your phone"}</span>
      </button>

      {open && (
        <div className="qr-card" data-testid="qr-card">
          <svg
            className="qr-code"
            viewBox={QR_VIEWBOX}
            role="img"
            aria-label={`QR code for ${label}`}
            data-testid="qr-code"
          >
            <path d={QR_PATH} fill="currentColor" shapeRendering="crispEdges" />
          </svg>
          <p className="qr-url">{label}</p>
        </div>
      )}
    </div>
  );
}

/** Drawn in the same line family as every other icon in the project. */
function QrGlyph() {
  return (
    <svg
      className="qr-glyph"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3h-3zM19 19h2v2h-2zM14 21h1M21 14h.01" />
    </svg>
  );
}
