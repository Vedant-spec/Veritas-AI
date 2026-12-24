import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/sora";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "VERITAS AI", template: "%s | VERITAS AI" },
  description: "Detect. Verify. Stay Secure.",
  icons: { icon: "/icon.svg" },
  // The interface is already dark. This asks the Dark Reader extension not to recolour it, which
  // otherwise turns every link blue and washes out the palette.
  other: { "darkreader-lock": "true" },
};
export const viewport: Viewport = { colorScheme: "dark", themeColor: "#050d1b" };
// Every page is per-request: the CSP nonce and session must never be cached.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
