/**
 * Pulls the seed catalogue's *factual* half from Myntra and freezes it.
 *
 * `implementationplan.md` §4 and `architectureplan.md` §11.4: catalogue imagery
 * is downloaded at build time into /public/images and never hotlinked, so
 * nothing in the room depends on the network. This script is the only thing in
 * the project that touches the network at all, it is run by hand, and both its
 * outputs — data/catalogue.generated.ts and public/images/ — are committed.
 *
 *   node scripts/fetch-catalogue.mjs [--force]
 *
 * What it writes is only what Myntra actually holds: brand, title, price, MRP,
 * discount, rating, sizes, colour swatch, colourways, composition, care and the
 * listing bullets. It writes no fabric axis, because Myntra has none to give —
 * that is the whole argument (`reference-capture.md` §6). The axes are authored
 * by hand in data/fabric.ts and marked `predicted`.
 */

import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const IMAGE_DIR = path.join(ROOT, "public", "images");
const OUT = path.join(ROOT, "data", "catalogue.generated.ts");
const FORCE = process.argv.includes("--force");

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

/** Myntra's CDN takes transform parameters inline (`reference-capture.md` §7). */
const TRANSFORM = "h_1080,q_80,w_810";
const IMAGES_PER_PRODUCT = 4;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const exists = (p) =>
  access(p).then(
    () => true,
    () => false,
  );

async function fetchPdp(source) {
  const url = `https://www.myntra.com/${source.path}`;
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`${source.id}: HTTP ${res.status} for ${url}`);
  const html = await res.text();
  const match = html.match(/window\.__myx\s*=\s*(\{[\s\S]*?\});?\s*<\/script>/);
  if (!match) throw new Error(`${source.id}: no state blob at ${url}`);
  const pdp = JSON.parse(match[1]).pdpData;
  if (!pdp) throw new Error(`${source.id}: no pdpData at ${url}`);
  if (pdp.id !== source.styleId) {
    throw new Error(`${source.id}: expected style ${source.styleId}, got ${pdp.id}`);
  }
  return pdp;
}

/** Strips the CDN's transform prefix so we can re-request our own dimensions. */
function normaliseImageUrl(raw) {
  const tail = String(raw).match(/\/v1\/assets\/images\/.*$/);
  if (!tail) return null;
  return `https://assets.myntassets.com/${TRANSFORM}${tail[0]}`;
}

async function downloadImages(source, pdp) {
  const dir = path.join(IMAGE_DIR, String(source.styleId));
  await mkdir(dir, { recursive: true });

  const urls = (pdp.media?.albums ?? [])
    .flatMap((album) => album.images ?? [])
    .map((image) => normaliseImageUrl(image.secureSrc ?? image.src))
    .filter(Boolean)
    .slice(0, IMAGES_PER_PRODUCT);

  if (!urls.length) throw new Error(`${source.id}: no images in payload`);

  const local = [];
  for (const [index, url] of urls.entries()) {
    const file = `${index + 1}.jpg`;
    const dest = path.join(dir, file);
    const localPath = `/images/${source.styleId}/${file}`;
    local.push(localPath);

    if (!FORCE && (await exists(dest))) continue;

    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (!res.ok) throw new Error(`${source.id}: image HTTP ${res.status} ${url}`);
    await pipeline(Readable.fromWeb(res.body), createWriteStream(dest));
    await sleep(250);
  }
  return local;
}

/** The payload gives a percentage, not a rupee figure. Myntra floors the result. */
function discountPercent(pdp) {
  return pdp.discounts?.[0]?.discountPercent ?? 0;
}

function discountedPrice(pdp) {
  return Math.floor(pdp.mrp * (1 - discountPercent(pdp) / 100));
}

/**
 * The `CONTENT_GROUPS` accordion Myntra actually renders — Product Details,
 * Size & Fit, Material & Care (`reference-capture.md` §5). Kept verbatim, HTML
 * stripped to bullets, so the PDP in P3 shows Myntra's own copy rather than ours.
 */
function contentGroups(pdp) {
  const decode = (s) =>
    s
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, " ")
      .trim();

  return (pdp.productDetails ?? [])
    .map((entry) => {
      const html = String(entry.description ?? "");
      const bullets = html
        .split(/<li>|<br\s*\/?>/i)
        .map((chunk) => decode(chunk.replace(/<[^>]+>/g, "")))
        .filter(Boolean);
      // Myntra title-cases inconsistently — "Product Details" but "SIZE & FIT".
      // Normalise to their PDP rendering, which is title case throughout.
      const title = String(entry.title ?? "")
        .toLowerCase()
        .replace(/\b[a-z]/g, (c) => c.toUpperCase())
        .replace(/\bAnd\b/g, "and");
      return { title, bullets };
    })
    .filter((g) => g.title && g.bullets.length);
}

/** The composition string — fibre, not hand (`reference-capture.md` §6). */
function composition(groups) {
  const care = groups.find((g) => /material/i.test(g.title));
  return care?.bullets.find((b) => /%/.test(b)) ?? null;
}

function sizes(pdp) {
  return (pdp.sizes ?? [])
    .filter((s) => s.label)
    .map((s) => ({
      label: String(s.label),
      available: Boolean(s.available),
      // The payload carries no stock count. The `1 left` chip is a demo state
      // authored in data/products.ts, not something Myntra publishes here.
      inventory: 0,
    }));
}

function colourways(pdp, styleId) {
  return (pdp.colours ?? [])
    .map((c) => ({
      styleId: c.styleid ?? c.styleId,
      label: String(c.colour ?? c.baseColour ?? "").trim(),
      hex: c.baseColourHex ?? null,
    }))
    .filter((c) => c.styleId && c.styleId !== styleId);
}

function serialise(records) {
  const header = `/**
 * GENERATED — do not edit by hand.
 *
 * Written by scripts/fetch-catalogue.mjs from the pinned style IDs in
 * scripts/catalogue-sources.json. Re-run that script to refresh it.
 *
 * This is the half of the catalogue Myntra actually holds. Note what is absent:
 * there is no weight, no thickness, no opacity, no structure — the only tactile
 * signal on any of these garments is the word "Stretchable" in a bullet list
 * (\`reference-capture.md\` §6). The fabric axes the engine reasons over are
 * authored in data/fabric.ts and marked \`predicted\`, because predicting them is
 * the proposal.
 *
 * Fetched ${new Date().toISOString().slice(0, 10)}.
 */

import type { CatalogueRecord } from "./types";

export const CATALOGUE_RECORDS: Record<string, CatalogueRecord> = `;

  const body = JSON.stringify(
    Object.fromEntries(records.map((r) => [r.id, r])),
    null,
    2,
  );
  return `${header}${body};\n`;
}

async function main() {
  const sources = JSON.parse(
    await readFile(path.join(ROOT, "scripts", "catalogue-sources.json"), "utf8"),
  ).products;

  const records = [];
  for (const source of sources) {
    const pdp = await fetchPdp(source);
    const groups = contentGroups(pdp);
    const images = await downloadImages(source, pdp);

    records.push({
      id: source.id,
      styleId: source.styleId,
      brand: String(pdp.brand?.name ?? "").trim(),
      name: String(pdp.name ?? "").trim(),
      price: discountedPrice(pdp),
      mrp: pdp.mrp,
      discountPct: discountPercent(pdp),
      rating: Number((pdp.ratings?.averageRating ?? 0).toFixed(2)),
      ratingCount: pdp.ratings?.totalCount ?? 0,
      colourLabel: String(pdp.baseColour ?? "").trim(),
      // Myntra's own swatch bucket, pinned in catalogue-sources.json — the PDP
      // payload carries only the colour *word*. See the note in that file.
      colourHex: source.colourHex ?? null,
      sizes: sizes(pdp),
      colourways: colourways(pdp, source.styleId),
      contentGroups: groups,
      composition: composition(groups),
      // The evidence exhibit (`reference-capture.md` §6): everything Myntra
      // holds about this garment as structured attributes. Note that on a
      // ₹3,899 pair of jeans the only tactile field is `Stretch: Stretchable`.
      articleAttributes: pdp.articleAttributes ?? {},
      images,
      sourcePath: source.path,
    });

    console.log(
      `✓ ${source.id.padEnd(24)} ${records.at(-1).brand} · ${images.length} images`,
    );
    await sleep(1500);
  }

  await writeFile(OUT, serialise(records));
  console.log(`\nWrote ${records.length} records to data/catalogue.generated.ts`);
}

await main();
