import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tests build into their own folder so they never disturb a running dev server.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  // Content lives in the database, so pages render per request (see `dynamic` exports).
  images: { unoptimized: true },
  serverExternalPackages: ["@aws-sdk/client-dynamodb", "@aws-sdk/lib-dynamodb"],
  // Gated resume view: never indexed, and share-link tokens never leak through Referer.
  async headers() {
    const priv = [
      { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
      { key: "Referrer-Policy", value: "no-referrer" },
    ];
    return [
      { source: "/r/:path*", headers: priv },
      { source: "/view", headers: priv },
      { source: "/api/view/:path*", headers: priv },
    ];
  },
};

export default nextConfig;
