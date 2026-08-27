/**
 * Profiles — Myntra's "Who is this purchased for?" (`reference-capture.md` §18).
 *
 * Every delivered order in the real app is attributed to a named person. That
 * attribution is not decoration: the anchor filter `purchasedFor === activeProfile`
 * is mandatory and DEMO-CRITICAL (`edgecase.md` §4.2). Without it the engine can
 * compare a man's jeans against a kurta bought for his mother, which is the most
 * embarrassing output this feature could produce in front of leadership.
 *
 * Three profiles, each earning its place:
 */
import type { Profile, ProfileId } from "./types";

export const PROFILES: Profile[] = [
  // The shopper. Owns the wardrobe the demo runs on.
  { id: "arvind", name: "Arvind", isPrimary: true },
  // Owns exactly one garment — a kurta. Viewing that kurta as Arvind must give
  // an invitation, not a comparison, because the kurta is in the household but
  // not in *his* wardrobe. That is the profile filter, visible in one tap.
  { id: "amma", name: "Amma", isPrimary: false },
  // Owns nothing at all, so INVITE_NO_HISTORY is reachable by switching to her
  // rather than by clearing state (`edgecase.md` §3, row 3).
  { id: "ananya", name: "Ananya", isPrimary: false },
];

export const DEFAULT_PROFILE_ID: ProfileId = "arvind";

export function getProfile(id: ProfileId): Profile | undefined {
  return PROFILES.find((profile) => profile.id === id);
}

/**
 * The delivery address, in one place.
 *
 * It is on the PDP, on the home top bar and on the checkout, and three copies
 * of a person's address in three components is how one of them ends up
 * different. Only what the artefact already carried is here: a name and a
 * street line, truncated exactly as the app truncates it. Pincode and phone are
 * **deliberately absent** — the reference screenshots hold real account data
 * that never leaves this machine (`CLAUDE.md`), and completing a real address
 * with invented digits is worse than showing less of it.
 */
export const SHIPPING_ADDRESS = {
  name: "Arvind Chaudhary",
  line: "3/736 Kala Kuan,…",
} as const;
