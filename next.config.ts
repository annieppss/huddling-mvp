import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev-only photos must not be included in the server deployment traces.
  outputFileTracingExcludes: {
    "/*": ["./.lab-photos/**/*"],
  },
  cacheComponents: true,
  partialPrefetching: true,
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
