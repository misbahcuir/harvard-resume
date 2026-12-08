import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

/** Makes the site installable ("Add to Home Screen"), opening full screen like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${SITE_NAME}: Harvard-style resume builder`,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/resumes?source=app",
    scope: "/",
    display: "standalone",
    background_color: "#faf8f5",
    theme_color: "#a51c30",
    categories: ["productivity", "business", "education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "My resumes", url: "/resumes", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Convert my CV", url: "/resumes?convert=1", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
