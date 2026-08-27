import { Home } from "@/components/home/Home";
import "@/components/shell/shell.css";
import "@/components/home/home.css";

/**
 * `/` — home (`implementationplan.md` §7, `reference-capture.md` §13).
 *
 * The route does nothing but mount the feed, the same shape the PDP route
 * keeps. Everything visible is in `components/home` and `components/shell`.
 *
 * This replaces the P0 scaffold page, which listed the build's own phases. It
 * had one job — give the production URL something honest to render before there
 * was an app — and the app is now what it renders instead.
 */
export default function HomePage() {
  return <Home />;
}
