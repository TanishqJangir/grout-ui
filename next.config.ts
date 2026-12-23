import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Components that moved, so old links keep working.
  async redirects() {
    return [
      {
        source: "/component/backgrounds/ascii-clouds",
        destination: "/component/banners/ascii-clouds",
        permanent: true,
      },
      { source: "/component/backgrounds", destination: "/background", permanent: true },
      {
        source: "/component/backgrounds/koi-pond",
        destination: "/background/pixel-art/koi-pond",
        permanent: true,
      },
      {
        source: "/component/sections/unfolding-ring",
        destination: "/section/hero/unfolding-ring",
        permanent: true,
      },
    ];
  },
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
