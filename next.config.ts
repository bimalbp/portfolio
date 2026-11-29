import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tests build into their own folder so they never disturb a running dev server.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  // Content lives in the database, so pages render per request (see `dynamic` exports).
  images: { unoptimized: true },
  serverExternalPackages: ["@aws-sdk/client-dynamodb", "@aws-sdk/lib-dynamodb"],
};

export default nextConfig;
