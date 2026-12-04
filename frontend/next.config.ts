import type { NextConfig } from "next";

const apiUrl = process.env.WAITLOOP_API_URL || "http://localhost:8000";

const nextConfig: NextConfig = {
  output: "standalone",
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${apiUrl}/api/:path*` },
      { source: "/r/:path*", destination: `${apiUrl}/r/:path*` },
      { source: "/health", destination: `${apiUrl}/health` },
    ];
  },
};

export default nextConfig;
