import Link from "next/link";
import { Coffee, FileText, Heart, ShieldCheck } from "lucide-react";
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
  {
    title: "Support",
    links: [
      { label: "Buy me a coffee", href: SUPPORT_URL, external: true },
      { label: "Back up my resumes", href: "/resumes" },
    ],
  },
];

/** Site-wide footer. */
export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-crimson text-white">
              <FileText size={18} strokeWidth={2.2} />
            </span>
            <span className="font-hero text-lg font-bold tracking-[-0.02em]">Crimson Resume</span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-soft">
            Free Harvard-style resumes and CVs. Build from scratch or convert your current CV, then download a polished PDF or Word file.
          </p>
          <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-emerald-600" />
            No account, no ads. Your resumes are saved only in this browser.
          </p>
        </div>

        {COLUMNS.map((col) => (
          <div key={col.title}>
            <p className="text-xs font-semibold uppercase tracking-widest text-ink-soft">{col.title}</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {col.links.map((l) =>
                "external" in l && l.external ? (
                  <li key={l.label}>
                    <a href={l.href} target="_blank" rel="noopener noreferrer" className="text-ink/80 transition hover:text-crimson">
                      {l.label}
                    </a>
                  </li>
                ) : (
                  <li key={l.label}>
                    <Link href={l.href} className="text-ink/80 transition hover:text-crimson">
                      {l.label}
                    </Link>
                  </li>
                ),
              )}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-ink-soft sm:flex-row sm:px-6">
          <p>
            © Crimson Resume · Not affiliated with or endorsed by Harvard University.
          </p>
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
