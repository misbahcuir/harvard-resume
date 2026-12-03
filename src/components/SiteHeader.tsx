"use client";

import Link from "next/link";
import { FileText, FolderOpen } from "lucide-react";
import { useHydrated, useResumeStore } from "@/lib/store";

export function SiteHeader() {
  const hydrated = useHydrated();
  const count = useResumeStore((s) => s.resumes.length);
  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-crimson text-white shadow-[0_4px_12px_-4px_rgb(165_28_48/0.6)]">
            <FileText size={18} strokeWidth={2.2} />
          </span>
          <span className="font-hero text-lg font-bold tracking-[-0.02em]">Crimson Resume</span>
        </Link>
        <nav className="flex items-center gap-1.5 text-sm">
          <Link href="/#templates" className="hidden rounded-xl px-3 py-2 font-medium text-ink-soft transition hover:bg-paper hover:text-ink sm:block">
            Templates
          </Link>
          <Link
            href="/resumes"
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 font-medium transition hover:border-ink/20"
          >
            <FolderOpen size={15} className="text-ink-soft" />
            <span>My resumes</span>
            {hydrated && count > 0 && (
              <span className="rounded-full bg-crimson px-1.5 text-[11px] font-semibold leading-[18px] text-white">{count}</span>
            )}
          </Link>
        </nav>
      </div>
    </header>
  );
}
