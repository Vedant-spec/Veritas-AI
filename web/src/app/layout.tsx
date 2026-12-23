import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/sora";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "VERITAS AI", template: "%s | VERITAS AI" },
  description: "Detect. Verify. Stay Secure.",
  icons: { icon: "/icon.svg" },
};
// Every page is per-request: the CSP nonce and session must never be cached.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
