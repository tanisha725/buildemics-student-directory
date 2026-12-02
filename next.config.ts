import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  // Public pages read from the database on every request (no page cache), so a
  // student who withdraws consent disappears from the directory immediately.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  serverExternalPackages: ["pg"],
  experimental: {
    serverActions: { bodySizeLimit: "5mb" },
  },
};

export default nextConfig;
