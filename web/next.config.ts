import type { NextConfig } from "next";

const config: NextConfig = {
  turbopack: { root: import.meta.dirname },
  poweredByHeader: false,
  serverExternalPackages: ["@node-rs/argon2", "sharp"],
  async headers() {
    // Pages get their headers from src/proxy.ts; API routes are excluded from the proxy.
    return [{ source: "/api/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "X-Frame-Options", value: "DENY" }, { key: "Referrer-Policy", value: "no-referrer" }] }];
  },
};
export default config;
