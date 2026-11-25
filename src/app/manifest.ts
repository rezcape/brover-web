import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BROVER — Deteksi Dini Kesehatan Ayam Broiler",
    short_name: "BROVER",
    description:
      "Sistem inspeksi berkala berbasis Hybrid Edge-Cloud dan Multi-Modal AI untuk peternak ayam broiler.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f6f3",
    theme_color: "#1d4a36",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
