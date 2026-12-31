import type { MetadataRoute } from "next";
import { LEGAL_DOCS } from "@/lib/legal-content";
import { appUrl } from "@/lib/stripe";

export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/partenaires", ...Object.keys(LEGAL_DOCS).map((s) => `/legal/${s}`)].map((p) => ({ url: `${appUrl()}${p}` }));
}
