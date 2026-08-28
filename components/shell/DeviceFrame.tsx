import type { ReactNode } from "react";
import { QrHandoff } from "./QrHandoff";

/**
 * Desktop framing — `architectureplan.md` §12.
 *
 * Under 640px the app is full-bleed: it *is* the phone. At 640px and above it
 * becomes a 390×844 frame on a neutral ground, so a laptop plugged into a
 * projector shows a phone rather than a stretched web page.
 *
 * Rotation is refused rather than reflowed (`edgecase.md` §9). Myntra's app is
 * portrait-locked, as every shopping app is, so a landscape layout would be a
 * screen Myntra does not have — and inventing screens is the one thing this
 * prototype must not do. A web page cannot lock orientation the way a native app
 * can (`screen.orientation.lock()` is unsupported in Safari on iOS and needs
 * fullscreen on Android), so the honest equivalent is to say what a
 * portrait-locked app says: this experience is portrait.
 *
 * The prompt is scoped to phones held sideways, not to landscape generally — a
 * laptop is landscape by definition, and a tablet on its side has ample height
 * for the frame. See the media query in device-frame.css.
 *
 * The ground also carries the QR handoff at ≥640px, for the reader who opens
 * the link on a desktop with nobody beside them to say "this is a phone app".
 */
export function DeviceFrame({ children }: { children: ReactNode }) {
  return (
    <div className="device-ground">
      <div className="device-frame" data-testid="device-frame">
        <div className="device-viewport">{children}</div>
      </div>
      <QrHandoff />
      <div className="rotate-prompt" data-testid="rotate-prompt">
        <RotateIcon />
        <p className="rotate-prompt-title">Rotate your device</p>
        <p className="rotate-prompt-body">Myntra is designed for portrait.</p>
      </div>
    </div>
  );
}

function RotateIcon() {
  return (
    <svg
      className="rotate-prompt-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="7" y="2" width="10" height="20" rx="2" />
      <path d="M12 18h.01" />
      <path d="M3.5 9.5a9 9 0 0 1 2.2-3.6" />
      <path d="M20.5 14.5a9 9 0 0 1-2.2 3.6" />
    </svg>
  );
}
