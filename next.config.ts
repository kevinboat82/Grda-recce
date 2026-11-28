import type { NextConfig } from "next";
import path from "node:path";
import withSerwistInit from "@serwist/next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Keep tracing inside this project (parent folder has another lockfile).
  outputFileTracingRoot: path.join(__dirname),
  // Avoid webpack chunk mismatches with leaflet's browser-only APIs.
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }
    return config;
  },
};

// Serwist only for production builds — keeps `next dev` free of SW/webpack wrap issues.
const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
  additionalPrecacheEntries: [{ url: "/~offline", revision: "1" }],
});

export default process.env.NODE_ENV === "development"
  ? nextConfig
  : withSerwist(nextConfig);
