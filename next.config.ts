import type { NextConfig } from "next";

const API = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || "https://api.157-180-44-243.sslip.io").origin;
const TILES = "https://tiles.openfreemap.org"; // fond de carte de « Ce soir »
const dev = process.env.NODE_ENV === "development";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${API}`,
  "font-src 'self'",
  `connect-src 'self' ${API} ${TILES}${dev ? " ws:" : ""}`,
  "worker-src 'self' blob:", // calculs de la carte
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: csp },
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(self)" },
      ],
    }, {
      source: "/lieux-paris.json",
      headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
    }];
  },
};

export default nextConfig;
