import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FIGO",
    short_name: "FIGO",
    description: "Les petites annonces des étudiants.",
    start_url: "/",
    display: "standalone",
    background_color: "#0e0f22",
    theme_color: "#0e0f22",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
