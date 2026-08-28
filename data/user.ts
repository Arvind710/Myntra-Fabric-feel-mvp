/**
 * Profiles — Myntra's "Who is this purchased for?" (`reference-capture.md` §18).
 *
 * Every delivered order in the real app is attributed to a named person. That
 * attribution is not decoration: the anchor filter `purchasedFor === activeProfile`
 * is mandatory and DEMO-CRITICAL (`edgecase.md` §4.2). Without it the engine can
 * compare the shopper's jeans against a kurta bought for their mother, which is the most
 * embarrassing output this feature could produce in front of leadership.
 *
 * Three profiles, each earning its place:
 */
import type { Profile, ProfileId } from "./types";

export const PROFILES: Profile[] = [
  // The shopper. Owns the wardrobe the demo runs on.
  { id: "aryaan", name: "Aryaan", isPrimary: true },
  // Owns exactly one garment — a kurta. Viewing that kurta as Aryaan must give
  // an invitation, not a comparison, because the kurta is in the household but
  // not in *his* wardrobe. That is the profile filter, visible in one tap.
  { id: "amma", name: "Amma", isPrimary: false },
  // Owns nothing at all, so INVITE_NO_HISTORY is reachable by switching to her
  // rather than by clearing state (`edgecase.md` §3, row 3).
  { id: "ananya", name: "Ananya", isPrimary: false },
];

export const DEFAULT_PROFILE_ID: ProfileId = "aryaan";

export function getProfile(id: ProfileId): Profile | undefined {
  return PROFILES.find((profile) => profile.id === id);
}

/**
 * The delivery address, in one place.
 *
 * It is on the PDP, on the home top bar, on the wishlist, on the profile and on
 * the checkout, and five copies of a person's address in five components is how
 * one of them ends up different.
 *
 * **The shopper is a persona, not the author.** The artefact used to carry the
 * real account behind the reference screenshots — a real name and a real street
 * — and it is a public URL that goes in a deck. Aryaan Rathore is the shopper
 * now, supplied on 28 Aug, and the address is complete: it is a made-up
 * resident of a real place, which is the right way round.
 *
 * The full line is stored and the **top bar truncates it in CSS**
 * (`.topbar-address-text`), rather than the data carrying a baked-in ellipsis
 * that every other surface then has to live with.
 *
 * Still no phone number. None was given, and inventing digits for a contact
 * field is the one part of an address that could be dialled.
 */
export const SHIPPING_ADDRESS = {
  name: "Aryaan Rathore",
  line: "NH 48, Sector 15 Part 2, Gurugram, Haryana 122001",
  /** The last six characters of `line`, named separately because the size sheet
   *  and `Review Order` print the pincode alone beside a delivery date
   *  (`reference-capture.md` §26). A unit check keeps the two in agreement. */
  pincode: "122001",
} as const;
