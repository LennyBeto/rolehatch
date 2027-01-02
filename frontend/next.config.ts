// frontend/next.config.ts
import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:8081";

const nextConfig: NextConfig = {
  // Import only the Chakra modules each page uses, for a smaller JavaScript bundle.
  experimental: {
    optimizePackageImports: ["@chakra-ui/react"],
  },

  // Dev-only: lets any device on a home LAN load dev assets so React hydrates.
  // Wildcards mean a changed DHCP address no longer breaks mobile testing.
  allowedDevOrigins: ["192.168.*.*", "10.0.*.*"],

  // Dev-only: proxy /api/* to FastAPI so the phone never needs the PC's IP
  // for the backend. Use IPv4 explicitly: localhost may resolve to ::1 while
  // the local backend listens on 127.0.0.1. Production is untouched.
  async rewrites() {
    if (!isDev) return [];
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
};

export default nextConfig;