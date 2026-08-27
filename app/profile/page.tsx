import { ProfileScreen } from "@/components/profile/ProfileScreen";
import "@/components/shell/shell.css";
import "@/components/profile/profile.css";

/**
 * `/profile` — reached from the top bar's avatar. Wishlist and Profile are
 * header icons in this app, not tabs (`reference-capture.md` §11).
 */
export default function ProfilePage() {
  return <ProfileScreen />;
}
