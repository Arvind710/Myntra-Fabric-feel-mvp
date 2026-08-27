"use client";

import { useEffect } from "react";

/**
 * A photograph that fails to load is repainted in Myntra's grey (`edgecase.md`
 * §9).
 *
 * `app/globals.css` gives every `img` that background already, which is most of
 * the fix — but Chrome still stamps its own small broken-image mark in the
 * corner, and **no selector can reach a broken image** to cover it. Setting the
 * CSS `content` property replaces the element's content outright, so the mark
 * has nothing left to draw. The grey comes from the same token as the
 * background, so the two halves cannot drift apart.
 *
 * One listener on the document rather than an `onError` on ten call sites: a
 * fallback a call site has to remember is a fallback the eleventh one forgets.
 * It listens in the **capture phase** because `error` on an image does not
 * bubble, and it sweeps once on mount for anything that failed before React
 * hydrated — between them the two cover every image in the artefact, including
 * on every client navigation after this, since the listener outlives the route.
 *
 * Renders nothing. It is a behaviour, not a widget.
 */
const GREY = "linear-gradient(var(--grey-100), var(--grey-100))";

function repaint(image: HTMLImageElement) {
  image.style.content = GREY;
}

export function ImageFallback() {
  useEffect(() => {
    const onError = (event: Event) => {
      if (event.target instanceof HTMLImageElement) repaint(event.target);
    };
    document.addEventListener("error", onError, true);
    for (const image of document.querySelectorAll("img")) {
      if (image.complete && image.naturalWidth === 0) repaint(image);
    }
    return () => document.removeEventListener("error", onError, true);
  }, []);

  return null;
}
