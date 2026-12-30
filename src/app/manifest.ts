import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Crumb — Homebaker Order & Ingredient Planner",
    short_name: "Crumb",
    description:
      "Mobile-first order queue, automatic ingredient aggregator, recipe book, and pantry tracker for homebakers.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF6F0",
    theme_color: "#C25E2E",
    orientation: "portrait",
    icons: [
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
