import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Let validation builds use a separate output without replacing a running dev server's build.
  distDir: process.env.NEXT_DIST_DIR || '.next',
};

export default nextConfig;
