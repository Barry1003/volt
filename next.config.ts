import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite (the local stand-in database) loads its own WebAssembly files, so Node requires it directly.
  serverExternalPackages: ["@electric-sql/pglite", "pglite-prisma-adapter"],
  experimental: {
    // React <ViewTransition> on navigations: page crossfade and the card-to-product photo morph.
    viewTransition: true,
  },
};

export default nextConfig;
