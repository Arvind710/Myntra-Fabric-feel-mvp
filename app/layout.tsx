import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { DeviceFrame } from "@/components/shell/DeviceFrame";
import { ImageFallback } from "@/components/shell/ImageFallback";
import { EntryRoute } from "@/lib/useBack";
import { AppStoreProvider } from "@/lib/store/AppStore";
import "./globals.css";
import "@/components/shell/device-frame.css";

/**
 * Figtree, Regular + Bold — verified from Myntra's own production CSS
 * (`reference-capture.md` §2). Self-hosted by next/font at build time, so the
 * artefact makes no runtime network call for type (`architectureplan.md` §13).
 * The fallback stack is Myntra's own and lives in tokens.css.
 */
const figtree = Figtree({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-figtree",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Myntra",
  description: "Fashion & Lifestyle",
  // A public URL circulating before the presentation serves nobody
  // (`architectureplan.md` §16).
  robots: { index: false, follow: false, nocache: true },
};

/*
 * `viewportFit: "cover"` is what makes `env(safe-area-inset-*)` mean anything:
 * without it iOS keeps the page inside the safe area, every inset resolves to
 * 0px, and the four rules that already reference them are dead code
 * (`implementationplan.md` §9). With it, the page runs edge to edge and each
 * bottom-sticky bar pads itself clear of the home indicator instead — which is
 * what the real app does, and the reason its tab bar looks taller on a notched
 * phone than on an SE.
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={figtree.variable}>
      <body>
        <ImageFallback />
        <EntryRoute />
        <AppStoreProvider>
          <DeviceFrame>{children}</DeviceFrame>
        </AppStoreProvider>
      </body>
    </html>
  );
}
