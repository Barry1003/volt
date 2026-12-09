import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // React <ViewTransition> on navigations: page crossfade and the card-to-product photo morph.
    viewTransition: true,
  },
};

export default nextConfig;
