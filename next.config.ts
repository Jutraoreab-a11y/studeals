import type { NextConfig } from "next";

const API = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || "https://api.157-180-44-243.sslip.io").origin;
const TILES = "https://tiles.openfreemap.org"; // fond de carte de « Ce soir »
// Formulaires de Stripe intégrés à FIGO : carte de l'acheteur, identité et IBAN du vendeur.
const STRIPE_JS = "https://js.stripe.com https://*.js.stripe.com https://connect-js.stripe.com";
const dev = process.env.NODE_ENV === "development";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${STRIPE_JS} https://checkout.stripe.com${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${API} https://*.stripe.com`,
  "font-src 'self'",
  `connect-src 'self' ${API} ${TILES} https://api.stripe.com https://checkout.stripe.com${dev ? " ws:" : ""}`,
  "worker-src 'self' blob:", // calculs de la carte
  `frame-src ${STRIPE_JS} https://checkout.stripe.com https://hooks.stripe.com`,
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
        { key: "Permissions-Policy", value: "camera=(self \"https://js.stripe.com\" \"https://connect-js.stripe.com\"), microphone=(), geolocation=(self)" },
      ],
    }, {
      source: "/lieux-paris.json",
      headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
    }];
  },
};

export default nextConfig;
