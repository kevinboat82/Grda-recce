import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GRDA Western Corridor Field Recce",
    short_name: "GRDA Recce",
    description:
      "Offline-first joint GRDA–Ghana Army–RVNL route reconnaissance & way-clearance field app.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F1F5F9",
    theme_color: "#0F172A",
    categories: ["navigation", "utilities", "productivity"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
