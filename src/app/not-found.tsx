import type { Metadata } from "next";
import Link from "next/link";
import { MobileNav } from "@/components/MobileNav";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page doesn't exist. Head back to Crimson Resume to build a free Harvard-style resume or CV.",
  robots: { index: false, follow: true },
};

// Next.js serves this with a real HTTP 404 status.
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-24 text-center sm:px-6">
        <p className="font-hero text-sm font-semibold uppercase tracking-widest text-crimson">Error 404</p>
        <h1 className="mt-3 font-hero text-4xl font-bold tracking-[-0.03em] sm:text-5xl">This page doesn&apos;t exist</h1>
        <p className="mt-4 max-w-md text-ink-soft">
          The link may be old or mistyped. Your resumes are safe: they&apos;re saved in this browser.
        </p>
        <nav aria-label="Helpful links" className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="inline-flex h-12 items-center rounded-2xl bg-crimson px-6 font-semibold text-white transition hover:bg-crimson-dark">
            Go to the homepage
          </Link>
          <Link href="/resumes" className="inline-flex h-12 items-center rounded-2xl border border-line bg-white px-6 font-semibold transition hover:border-ink/25">
            My resumes
          </Link>
        </nav>
      </main>
      <SiteFooter />
      <MobileNav />
    </>
  );
}
