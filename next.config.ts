import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  // Production is a static export served by the Worker. In development,
  // `next dev` serves the UI and proxies the API to `wrangler dev`.
  ...(dev
    ? {
        rewrites: async () => [
          { source: "/api/:path*", destination: "http://localhost:8787/api/:path*" },
        ],
      }
    : { output: "export" }),
};

export default nextConfig;
