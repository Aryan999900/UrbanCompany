import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Dynamic file-store APIs + pages — Cache Components off for Phase 1 */
  cacheComponents: false,
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
