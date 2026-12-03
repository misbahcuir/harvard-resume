"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, Coffee, Heart, Sparkles } from "lucide-react";
import { SUPPORT_URL } from "@/lib/support";

/** "Buy me a coffee" band shown just above the footer. */
export function SupportSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-[28px] border border-amber-200/70 bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 px-6 py-10 sm:px-12 sm:py-12"
      >
        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-amber-300/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-10 h-56 w-56 rounded-full bg-rose-300/25 blur-3xl" />

        <div className="relative flex flex-col items-center gap-8 text-center md:flex-row md:text-left">
          <motion.div
            className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white text-amber-600 shadow-[0_12px_30px_-12px_rgb(217_119_6/0.5)]"
            whileHover={{ rotate: -8, scale: 1.05 }}
            transition={{ type: "spring", stiffness: 300, damping: 14 }}
          >
            <Coffee size={36} />
          </motion.div>

          <div className="flex-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-amber-700">
              <Sparkles size={13} /> Free forever, kept alive by you
            </p>
            <h2 className="mt-2 font-hero text-3xl font-bold tracking-[-0.03em] sm:text-4xl">Did this help you? Buy me a coffee</h2>
            <p className="mt-3 max-w-2xl text-ink-soft">
              Crimson Resume is built and run by one person, with no ads, no paywall and no sign-up. If it saved you time or helped you land an
              interview, a small coffee keeps it free for the next student.
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-center gap-2">
            <a
              href={SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-14 items-center gap-2 rounded-2xl bg-amber-500 px-7 text-lg font-semibold text-white shadow-[0_10px_24px_-10px_rgb(217_119_6/0.9)] transition hover:bg-amber-600 active:scale-[0.98]"
            >
              <Coffee size={20} /> Buy me a coffee <ArrowUpRight size={18} />
            </a>
            <span className="flex items-center gap-1 text-xs text-ink-soft">
              <Heart size={12} className="fill-crimson text-crimson" /> Any amount helps
            </span>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
