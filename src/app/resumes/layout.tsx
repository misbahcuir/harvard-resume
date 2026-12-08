import type { Metadata } from "next";

// Private, per-browser page: keep it out of search results (still crawlable so the noindex is seen).
export const metadata: Metadata = {
  title: "My resumes",
  description: "Your saved Harvard-style resumes and CVs, stored privately in this browser.",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function ResumesLayout({ children }: LayoutProps<"/resumes">) {
  return children;
}
