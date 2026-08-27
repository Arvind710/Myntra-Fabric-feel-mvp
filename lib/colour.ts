/**
 * sRGB → CIELAB.
 *
 * Lives here rather than in `lib/engine` on purpose. The engine never converts
 * a colour at runtime — every `ColourProfile` in data/ carries its LAB triple
 * precomputed (`implementationplan.md` §4). This module exists to produce those
 * triples and to let eval E1 re-derive them and check the stored values, so a
 * hand-edited hex cannot silently drift away from its LAB.
 *
 * D65, 2° observer — the standard pairing for sRGB.
 */

const D65 = { x: 95.047, y: 100.0, z: 108.883 } as const;

export type Lab = [number, number, number];

function parseHex(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-f]{6}$/i.test(full)) {
    throw new Error(`Not a hex colour: ${hex}`);
  }
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

/** Undo the sRGB transfer function to get linear light. */
function linearise(channel: number): number {
  const c = channel / 255;
  return c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92;
}

function pivot(t: number): number {
  return t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27) * t + 16;
}

export function hexToLab(hex: string): Lab {
  const [r, g, b] = parseHex(hex).map(linearise) as [number, number, number];

  // sRGB D65 matrix, scaled to 0–100.
  const x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) * 100;
  const y = (r * 0.2126729 + g * 0.7151522 + b * 0.072175) * 100;
  const z = (r * 0.0193339 + g * 0.119192 + b * 0.9503041) * 100;

  const fx = pivot(x / D65.x);
  const fy = pivot(y / D65.y);
  const fz = pivot(z / D65.z);

  // `=== 0` catches negative zero, which a neutral grey produces and which
  // compares unequal under a deep-equality assertion.
  const round = (n: number) => {
    const r = Math.round(n * 100) / 100;
    return r === 0 ? 0 : r;
  };
  return [round(116 * fy - 16), round(500 * (fx - fy)), round(200 * (fy - fz))];
}

/**
 * CIE76 ΔE. Sufficient here: the gate is ΔE ≥ 5 (`evals.md` §5.3), well clear of
 * where CIE76's weaknesses in saturated blues start to matter, and a simpler
 * formula is easier to defend in the room than ΔE2000.
 */
export function deltaE(a: Lab, b: Lab): number {
  const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  return Math.round(d * 100) / 100;
}
