import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { COLOUR_TOKENS, VERIFIED_PALETTE } from "@/lib/tokens";

/**
 * Eval E0 — token conformance (`evals.md` §6.1, `implementationplan.md` §3).
 *
 * The static half. It reads `app/tokens.css` directly rather than a compiled
 * bundle, because the claim being checked is about the source of truth: every
 * colour in it is traceable to the verified palette, and the manifest and the
 * stylesheet agree on what exists.
 */

const TOKENS_CSS = readFileSync(
  path.resolve(__dirname, "../../app/tokens.css"),
  "utf8",
);

/** `--name: value;`, comments already stripped by the caller. */
function parseDeclarations(css: string): Map<string, string> {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const declarations = new Map<string, string>();
  for (const match of withoutComments.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    declarations.set(match[1], match[2].trim());
  }
  return declarations;
}

const declared = parseDeclarations(TOKENS_CSS);

const isColourValue = (value: string) =>
  value.startsWith("#") || value.startsWith("rgb");

describe("E0 · token conformance", () => {
  it("declares every token the manifest names", () => {
    const missing = COLOUR_TOKENS.filter((t) => !declared.has(t.name)).map(
      (t) => t.name,
    );
    expect(missing).toEqual([]);
  });

  it("names every colour it declares in the manifest", () => {
    const manifest = new Set(COLOUR_TOKENS.map((t) => t.name));
    const undeclaredColours = [...declared.entries()]
      .filter(([name, value]) => isColourValue(value) && !manifest.has(name))
      .map(([name]) => name);
    expect(undeclaredColours).toEqual([]);
  });

  it("traces every verified token to the production palette", () => {
    const strays: string[] = [];
    for (const token of COLOUR_TOKENS) {
      if (token.provenance !== "verified") continue;
      const value = declared.get(token.name)!.toLowerCase();
      if (!VERIFIED_PALETTE.includes(value)) {
        strays.push(`--${token.name}: ${value}`);
      }
    }
    expect(strays).toEqual([]);
  });

  it("confines reconstructed colour to the violet family", () => {
    // Violet has no captured hex (`reference-capture.md` §22). That is allowed,
    // and it is the only thing allowed — anything else off-palette is a mistake.
    const reconstructed = COLOUR_TOKENS.filter(
      (t) => t.provenance === "reconstructed",
    );
    for (const token of reconstructed) {
      expect(token.group).toBe("Intelligence · violet");
    }
  });

  it("keeps pink out of the feature and violet out of commerce", () => {
    // `evals.md` §6.1 — pink is commerce, violet is intelligence.
    const pinks = COLOUR_TOKENS.filter((t) => t.group === "Commerce · pink");
    const violets = COLOUR_TOKENS.filter(
      (t) => t.group === "Intelligence · violet",
    );
    for (const pink of pinks) {
      expect(declared.get(pink.name)!.toLowerCase()).toMatch(/^#ff3[ef]6c$/);
    }
    for (const violet of violets) {
      expect(violet.name.startsWith("violet")).toBe(true);
    }
  });

  it("reproduces the surface-dependent discount colour", () => {
    // `reference-capture.md` §16 — orange on grids, green in wishlist. The
    // inconsistency is the real app's; correcting it would be the defect.
    expect(declared.get("discount-grid")).toBe("#f06023");
    expect(declared.get("discount-wishlist")).toBe("#03a685");
    expect(declared.get("discount-grid")).not.toBe(
      declared.get("discount-wishlist"),
    );
  });

  it("carries Myntra's own font fallback stack", () => {
    // `reference-capture.md` §2 — copied verbatim from their declaration.
    const stack = declared.get("font-myntra")!;
    expect(stack).toContain("var(--font-figtree)");
    expect(stack).toContain("-apple-system");
    expect(stack).toContain("BlinkMacSystemFont");
    expect(declared.get("weight-regular")).toBe("400");
    expect(declared.get("weight-bold")).toBe("700");
  });

  it("holds the device frame metrics from architectureplan §12", () => {
    expect(declared.get("frame-width")).toBe("390px");
    expect(declared.get("frame-height")).toBe("844px");
    expect(declared.get("frame-breakpoint")).toBe("640px");
    expect(declared.get("tap-target-min")).toBe("44px");
  });
});

/**
 * Every stylesheet in the project except the two that are allowed their own
 * colour: the token layer, which *is* the palette, and the `?debug=1` overlay,
 * which is a developer instrument deliberately not styled as Myntra so it can
 * never be mistaken for the product (`architectureplan.md` §14).
 */
const OFF_PALETTE_BY_DESIGN = [
  path.join("app", "tokens.css"),
  path.join("components", "feature", "debug-overlay.css"),
];

function stylesheets(): string[] {
  const root = path.resolve(__dirname, "../..");
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(rel);
      else if (entry.name.endsWith(".css") && !OFF_PALETTE_BY_DESIGN.includes(rel)) {
        found.push(rel);
      }
    }
  };
  walk("app");
  walk("components");
  return found;
}

describe("E0 · no literal colour outside the token layer", () => {
  it("routes every colour reference through a token", () => {
    // The one-file claim in `implementationplan.md` §3. Any hex or rgb() in a
    // stylesheet other than tokens.css means the palette has a second home.
    //
    // The list is **discovered, not enumerated**: a stylesheet added in a later
    // phase and quietly left off a hand-written list would escape the check,
    // which is exactly how a second home for colour gets built.
    const offenders: string[] = [];
    for (const file of stylesheets()) {
      const css = readFileSync(path.resolve(__dirname, "../..", file), "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "");
      for (const match of css.matchAll(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi)) {
        offenders.push(`${file}: ${match[0]}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("finds the stylesheets it is meant to be checking", () => {
    // A discovered list that silently discovers nothing passes for the wrong
    // reason. These three must be in it, whatever else is.
    const found = stylesheets();
    expect(found).toContain(path.join("app", "globals.css"));
    expect(found).toContain(path.join("components", "shell", "device-frame.css"));
    expect(found).toContain(path.join("components", "feature", "feels-like.css"));
  });

  it("keeps literal colour out of components too, bar the brand mark", () => {
    // The debug overlay is exempt by design — it is a developer surface,
    // deliberately not styled as Myntra (`architectureplan.md` §14). The Myntra
    // wordmark is exempt because a logo is artwork rather than a palette entry,
    // and it is the only such artwork in the project.
    const exempt = new Set([
      path.join("components", "pdp", "icons.tsx"),
      path.join("components", "feature", "debug-overlay.css"),
      // `themeColor` is browser chrome, not page CSS, and the metadata API
      // cannot take a custom property. The test below pins it to the token
      // instead, which is a stronger check than the exemption is a hole.
      path.join("app", "layout.tsx"),
    ]);
    const root = path.resolve(__dirname, "../..");
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
        const rel = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(rel);
          continue;
        }
        if (!entry.name.endsWith(".tsx") || exempt.has(rel)) continue;
        const source = readFileSync(path.join(root, rel), "utf8").replace(
          /\/\*[\s\S]*?\*\//g,
          "",
        );
        for (const match of source.matchAll(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi)) {
          offenders.push(`${rel}: ${match[0]}`);
        }
      }
    };
    walk("app");
    walk("components");
    expect(offenders).toEqual([]);
  });

  it("pins the browser theme colour to the surface token", () => {
    const layout = readFileSync(
      path.resolve(__dirname, "../../app/layout.tsx"),
      "utf8",
    );
    const themeColor = layout.match(/themeColor:\s*"([^"]+)"/)?.[1];
    expect(themeColor).toBe(declared.get("surface"));
  });
});
