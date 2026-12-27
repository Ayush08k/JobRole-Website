import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/lib/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Find Jobs, Build Your Career`,
    short_name: SITE_NAME,
    description:
      "Search verified jobs, internships, and walk-in drives across all 29 Indian states & remote on JobRole.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f7fa",
    theme_color: "#0b3d24",
    icons: [
      {
        src: "/jobrole-logo-stacked.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/jobrole-logo-stacked.png",
        sizes: "192x192",
        type: "image/png",
      },
    ],
  };
}
