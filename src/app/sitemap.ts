import type { MetadataRoute } from "next";
import { CONTENT_UPDATED, SITE_URL } from "@/lib/site";

/**
 * Only public, indexable pages belong here. The editor and "My resumes" are private,
 * per-browser pages (noindex), and resumes live in localStorage, so there are no
 * database routes to list.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      lastModified: new Date(CONTENT_UPDATED),
      changeFrequency: "monthly",
      priority: 1,
      images: [`${SITE_URL}/opengraph-image`],
    },
  ];
}
