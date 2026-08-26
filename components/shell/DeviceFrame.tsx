import type { ReactNode } from "react";

/**
 * Desktop framing — `architectureplan.md` §12.
 *
 * Under 640px the app is full-bleed: it *is* the phone. At 640px and above it
 * becomes a 390×844 frame on a neutral ground, so a laptop plugged into a
 * projector shows a phone rather than a stretched web page.
 *
 * The breakpoint is expressed as a container query on the viewport via plain
 * CSS rather than a Tailwind screen, because the frame's dimensions live in
 * tokens.css and both sides of the rule have to read the same numbers.
 */
export function DeviceFrame({ children }: { children: ReactNode }) {
  return (
    <div className="device-ground">
      <div className="device-frame" data-testid="device-frame">
        <div className="device-viewport">{children}</div>
      </div>
    </div>
  );
}
