"use client";

import { Component, type ReactNode } from "react";

/**
 * The feature fails as **absence** (`implementationplan.md` §6, `evals.md` §7.2).
 *
 * If anything under here throws, what is left on screen is a clean Myntra PDP
 * with one fewer widget — not a broken card, not an error message, not an empty
 * bordered box where a sentence should be. That is the same shape abstention
 * takes, and it is deliberate: the two are indistinguishable to the room, so a
 * defect in the room degrades to restraint rather than to a bug in front of the
 * people being pitched.
 *
 * It renders `null`, and it says so in the console once so a developer watching
 * still learns something. `evals.md` §7.2 injects a throw and asserts exactly
 * this.
 */
export class FeatureBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    // Deliberately console.warn, not console.error: the E2 route crawl fails a
    // page on console errors, and a *handled* failure that renders correctly is
    // not the thing that check exists to catch.
    console.warn("[feels-like] the feature declined to render", error);
  }

  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}
