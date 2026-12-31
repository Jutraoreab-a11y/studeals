import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/stripe";

export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/internal/", "/espace", "/marketplace", "/gigs", "/nightlife", "/teach", "/messages", "/account", "/commandes", "/settings", "/admin", "/acces-support"] },
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
