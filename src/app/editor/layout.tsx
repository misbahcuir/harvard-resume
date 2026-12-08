import type { Metadata } from "next";

// Private, per-browser page: keep it out of search results (still crawlable so the noindex is seen).
export const metadata: Metadata = {
  title: "Editor",
  description: "Edit your Harvard-style resume with a live preview and download it as PDF or Word.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function EditorLayout({ children }: LayoutProps<"/editor">) {
  return children;
}
