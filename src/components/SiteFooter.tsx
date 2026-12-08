import Image from "next/image";
import Link from "next/link";
import { Coffee, FileText, Heart } from "lucide-react";
import { SUPPORT_URL } from "@/lib/support";

const COLUMNS = [
  {
    title: "Build",
    links: [
      { label: "Start from scratch", href: "/#templates" },
      { label: "Convert my CV", href: "/" },
      { label: "My resumes", href: "/resumes" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Sample resumes & CVs", href: "/#samples" },
      { label: "All templates", href: "/#templates" },
      { label: "Harvard Career Services", href: "https://careerservices.fas.harvard.edu/", external: true },
    ],
  },
];

/** Site-wide footer: brand | about the developer | links. */
export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.1fr_1fr_auto] lg:gap-14">
        {/* Brand */}
        <div>
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-crimson text-white">
              <FileText size={18} strokeWidth={2.2} />
            </span>
            <span className="font-hero text-lg font-bold tracking-[-0.02em]">Crimson Resume</span>
          </Link>
          <p className="mt-4 text-sm leading-relaxed text-ink-soft md:max-w-sm">
            A free resume and CV builder in the Harvard style. Pick one of five templates, build from scratch or convert the CV you
            already have, and download a polished PDF or Word file.
          </p>
        </div>

        {/* About the developer */}
        <div>
          <a
            href="https://linkedin.com/in/misbahrumman"
            target="_blank"
            rel="noopener noreferrer"
            className="group block w-full rounded-2xl border border-line bg-paper/60 p-4 md:max-w-sm transition hover:-translate-y-0.5 hover:border-crimson/30 hover:bg-white hover:shadow-[0_14px_32px_-18px_rgb(28_25_23/0.3)]"
          >
            <div className="flex items-center gap-3">
              <Image
                src="/misbah.jpg"
                alt="Photo of Misbah, the developer of Crimson Resume"
                width={48}
                height={48}
                className="h-12 w-12 shrink-0 rounded-full object-cover shadow-sm ring-2 ring-white"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-ink-soft">Developed by</p>
                <p className="font-hero text-base font-bold leading-tight text-ink group-hover:text-crimson">Misbah</p>
              </div>
              <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0a66c2] px-2.5 py-1 text-[11px] font-semibold text-white">
                in <span className="hidden sm:inline">LinkedIn</span>
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              Postgraduate student and Research Assistant at the Department of International Relations, University of Chittagong.
            </p>
          </a>
        </div>
        {/* Links: two columns kept close together */}
        <div className="flex gap-12 sm:gap-14 md:col-span-2 lg:col-span-1 lg:justify-self-end">
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="text-xs font-semibold uppercase tracking-widest text-ink-soft">{col.title}</h2>
              <ul className="mt-3 space-y-1 text-sm">
                {col.links.map((l) =>
                  "external" in l && l.external ? (
                    <li key={l.label}>
                      <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-block py-1 text-ink/80 transition hover:text-crimson">
                        {l.label}
                      </a>
                    </li>
                  ) : (
                    <li key={l.label}>
                      <Link href={l.href} className="inline-block py-1 text-ink/80 transition hover:text-crimson">
                        {l.label}
                      </Link>
                    </li>
                  ),
                )}
              </ul>
            </nav>
          ))}
        </div>

      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-ink-soft sm:flex-row sm:px-6">
          <p className="text-center sm:text-left">© Crimson Resume · Not affiliated with or endorsed by Harvard University.</p>
          <a
            href={SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 font-medium text-ink transition hover:border-amber-400 hover:text-amber-700"
          >
            Made with <Heart size={12} className="fill-crimson text-crimson" /> · <Coffee size={13} /> Support
          </a>
        </div>
      </div>
    </footer>
  );
}
