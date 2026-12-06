import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    background_color: "#f7f7f2",
    description: "Private study, examination practice, and revision workspace.",
    display: "standalone",
    icons: [{ sizes: "any", src: "/icon.svg", type: "image/svg+xml" }],
    name: "myExamPrep",
    short_name: "myExamPrep",
    start_url: "/app",
    theme_color: "#4f46e5",
  };
}
