"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Coffee, Heart, X } from "lucide-react";
import { useEffect, useState } from "react";
import { SUPPORT_URL, hideSupportPrompt, onDownloaded, supportPromptHidden } from "@/lib/support";

/** Friendly "buy me a coffee" pop-up shown after a resume is downloaded. Mounted once in the layout. */
export function SupportPrompt() {
  const [kind, setKind] = useState<"pdf" | "docx" | null>(null);
  const [dontShow, setDontShow] = useState(false);

  useEffect(
    () =>
      onDownloaded((k) => {
        if (!supportPromptHidden()) setTimeout(() => setKind(k), 600); // let the download start first
      }),
    [],
  );

  const close = () => {
    if (dontShow) hideSupportPrompt();
    setKind(null);
  };

  return (
    <AnimatePresence>
      {kind && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/40 p-4 backdrop-blur-sm sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Support this free resume builder"
            className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
            initial={{ y: 30, scale: 0.97, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-gradient-to-br from-amber-100 via-orange-50 to-rose-100 px-6 pb-6 pt-7 text-center">
              <button onClick={close} aria-label="Close" className="absolute right-3 top-3 rounded-full p-1.5 text-ink-soft hover:bg-white/70">
                <X size={18} />
              </button>
              <motion.div
                className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-amber-700 shadow-md"
                initial={{ rotate: -12, scale: 0.8 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.1 }}
              >
                <Coffee size={30} />
              </motion.div>
              <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-amber-800">
                Your {kind === "pdf" ? "PDF" : "Word file"} is downloading
              </p>
              <h2 className="mt-1 font-hero text-2xl font-bold tracking-[-0.02em]">Good luck with your application!</h2>
            </div>
            <div className="px-6 pb-6 pt-5 text-center">
              <p className="text-sm leading-relaxed text-ink-soft">
                Crimson Resume is free, with no ads and no sign-up. If it saved you time, a small coffee helps keep it running and
                improving.
              </p>
              <a
                href={SUPPORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  hideSupportPrompt();
                  setKind(null);
                }}
                className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 font-semibold text-white shadow-[0_8px_20px_-8px_rgb(217_119_6/0.8)] transition hover:bg-amber-600"
              >
                <Coffee size={18} /> Buy me a coffee
              </a>
              <button onClick={close} className="mt-2 h-10 w-full rounded-xl text-sm font-medium text-ink-soft hover:bg-paper">
                Maybe later
              </button>
              <label className="mt-2 flex cursor-pointer items-center justify-center gap-2 text-xs text-ink-soft/80">
                <input type="checkbox" checked={dontShow} onChange={(e) => setDontShow(e.target.checked)} className="accent-crimson" />
                Don&apos;t show this again
              </label>
              <p className="mt-3 flex items-center justify-center gap-1 text-[11px] text-ink-soft/70">
                Made with <Heart size={11} className="fill-crimson text-crimson" /> for students and researchers
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
