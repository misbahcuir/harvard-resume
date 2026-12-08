/**
 * Canonical production URL, used for canonicals, Open Graph, robots.txt and sitemap.xml.
 * Order: NEXT_PUBLIC_SITE_URL (set this for a custom domain) → Vercel's production domain
 * (set automatically on every Vercel deployment, previews included) → local dev.
 */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel.replace(/\/+$/, "")}`;
  return "http://localhost:3000";
}

export const SITE_URL = resolveSiteUrl();
export const SITE_NAME = "Crimson Resume";
export const SITE_TITLE = "Crimson Resume | Harvard Style Resume & CV Builder";
// 140–160 characters
export const SITE_DESCRIPTION =
  "Build a Harvard-style resume or CV for free. Pick one of five templates, start from scratch or convert your CV, and download a polished PDF or Word file.";
export const AUTHOR = { name: "Misbah", url: "https://linkedin.com/in/misbahrumman" };
/** Bumped when the public page content changes; used as the sitemap's lastModified. */
export const CONTENT_UPDATED = "2026-12-08";
