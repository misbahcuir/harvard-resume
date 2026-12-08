"use client";

import Link from "next/link";
import { FileText, FolderOpen } from "lucide-react";
import { useHydrated, useResumeStore } from "@/lib/store";

export function SiteHeader() {
  const hydrated = useHydrated();
  const count = useResumeStore((s) => s.resumes.length);
  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-white/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-center gap-2 px-4 sm:gap-3 sm:px-6 md:h-16 md:justify-between">
        <Link href="/" className="flex min-h-11 min-w-0 items-center gap-2 sm:gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-crimson sm:h-9 sm:w-9 text-white shadow-[0_4px_12px_-4px_rgb(165_28_48/0.6)]">
            <FileText size={18} strokeWidth={2.2} />
          </span>
          <span className="whitespace-nowrap font-hero text-base font-bold tracking-[-0.02em] sm:text-lg">Crimson Resume</span>
        </Link>
        <nav aria-label="Main" className="hidden shrink-0 items-center gap-1.5 text-sm md:flex">
          <Link href="/#templates" className="inline-flex min-h-11 items-center rounded-xl px-3 font-medium text-ink-soft transition hover:bg-paper hover:text-ink pointer-fine:min-h-0 pointer-fine:py-2">
            Templates
          </Link>
          <Link
            href="/resumes"
            className="hidden min-h-11 items-center gap-1.5 whitespace-nowrap rounded-xl pointer-fine:min-h-0 md:inline-flex border border-line bg-white px-2.5 py-2 font-medium sm:gap-2 sm:px-3 transition hover:border-ink/20"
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
