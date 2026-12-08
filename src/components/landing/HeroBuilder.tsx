"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowRight, Bold, Download, Italic, List, PenLine } from "lucide-react";
import clsx from "clsx";
import { useEffect, useMemo, useState } from "react";
import { ScaledSheet } from "@/components/resume/ScaledSheet";
import { HeroCopy } from "./HeroCopy";
import { sampleResume } from "@/lib/sample";
import { TEMPLATE_LIST } from "@/lib/templates";
import type { TemplateId } from "@/lib/types";

const ease = [0.22, 1, 0.36, 1] as const;
const NAME = "Jordan A. Rivera";
const CYCLE_MS = 3200;

/**
 * First screen: "build from scratch", shown as the real editor at work.
 * The template switcher cycles through the five templates on a complete sample.
 */
export function HeroBuilder({ onStart }: { onStart: () => void }) {
  const reduce = useReducedMotion();
  const base = useMemo(() => sampleResume("classic", { stable: true }), []);
  const [tpl, setTpl] = useState(0);
  const [auto, setAuto] = useState(true);

  // Cycle the templates (stops once someone picks one; never with reduced motion)
  useEffect(() => {
    if (reduce || !auto) return;
    const t = setInterval(() => setTpl((i) => (i + 1) % TEMPLATE_LIST.length), CYCLE_MS);
    return () => clearInterval(t);
  }, [auto, reduce]);

  const templateId: TemplateId = TEMPLATE_LIST[tpl].id;
  // The sample is complete from the first paint: no blank name while something types
  const resume = useMemo(() => ({ ...base, templateId, personal: { ...base.personal, fullName: NAME } }), [base, templateId]);

  // Above the fold: everything is visible at once; only a short, small rise
  const enter = (delay: number) => ({
    initial: { y: 8 },
    animate: { y: 0 },
    transition: { delay: delay / 3, duration: 0.25, ease },
  });

  return (
    <section className="relative overflow-hidden" data-enter>
      <div className="hero-wash pointer-events-none absolute inset-0" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-10 sm:px-6 sm:py-12 lg:grid-cols-[1fr_1fr] lg:gap-12 lg:py-16">
        {/* Copy */}
        <div className="min-w-0 text-center lg:text-left">
          <HeroCopy />

          <motion.div {...enter(0.24)} className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <button
              onClick={onStart}
              className="inline-flex h-14 w-full items-center justify-center gap-2.5 whitespace-nowrap rounded-2xl bg-crimson px-7 text-lg font-semibold text-white shadow-[0_8px_20px_-8px_rgb(165_28_48/0.7)] transition hover:-translate-y-0.5 hover:bg-crimson-dark active:translate-y-0 active:scale-[0.98] sm:w-auto"
            >
              <PenLine size={19} /> Start a blank resume
            </button>
            <a
              href="#templates"
              className="group inline-flex h-14 w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-line bg-white px-6 font-semibold transition hover:-translate-y-0.5 hover:border-ink/25 active:translate-y-0 sm:w-auto"
            >
              See the templates <ArrowRight size={17} className="transition group-hover:translate-x-0.5" />
            </a>
          </motion.div>

          <motion.a
            {...enter(0.32)}
            href="#convert"
            className="group mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink-soft transition hover:text-crimson"
          >
            Already have a CV? Convert it to Harvard style
            <ArrowDown size={15} className="transition group-hover:translate-y-0.5" />
          </motion.a>
        </div>

        {/* The editor at work */}
        <motion.div
          initial={{ y: 12 }}
          animate={{ y: 0 }}
          transition={{ delay: 0.05, duration: 0.3, ease }}
          className="w-full min-w-0"
          aria-hidden="true"
        >
          <div className="overflow-hidden rounded-[22px] bg-white shadow-[0_2px_4px_rgb(0_0_0/0.04),0_30px_70px_-24px_rgb(28_25_23/0.32)] ring-1 ring-line/80">
            {/* window bar */}
            <div className="flex items-center gap-3 border-b border-line bg-paper/60 px-4 py-2.5">
              <span className="flex gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
              </span>
              <div className="ml-1 flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
                {TEMPLATE_LIST.map((t, i) => (
                  <button
                    key={t.id}
                    tabIndex={-1}
                    onClick={() => {
                      setAuto(false);
                      setTpl(i);
                    }}
                    className={clsx(
                      "relative shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition",
                      i === tpl ? "text-white" : "text-ink-soft hover:bg-ink/5 hover:text-ink",
                    )}
                  >
                    {i === tpl && (
                      <motion.span layoutId="hero-tpl" className="absolute inset-0 rounded-lg bg-crimson" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                    )}
                    <span className="relative">{t.name}</span>
                  </button>
                ))}
              </div>
              <span className="hidden shrink-0 items-center gap-1 rounded-lg bg-crimson px-2.5 py-1 text-[11px] font-semibold text-white sm:inline-flex">
                <Download size={12} /> PDF
              </span>
            </div>

            <div className="grid sm:grid-cols-[0.82fr_1.18fr]">
              {/* form */}
              <div className="hidden flex-col gap-3 border-r border-line bg-paper/40 p-4 sm:flex">
                <p className="text-xs font-semibold">Personal details</p>
                <FakeField label="Full name">
                  {NAME}
                </FakeField>
                <FakeField label="Email">jrivera@college.example.edu</FakeField>
                <FakeField label="Location">Cambridge, MA</FakeField>
                <p className="mt-1 text-xs font-semibold">Experience</p>
                <div className="rounded-lg border border-line bg-white">
                  <div className="flex items-center gap-2 border-b border-line/70 px-2 py-1 text-ink-soft">
                    <Bold size={11} strokeWidth={2.6} />
                    <Italic size={11} />
                    <List size={12} />
                  </div>
                  <div className="space-y-1.5 px-2.5 py-2 text-[10.5px] leading-snug text-ink">
                    <p className="flex gap-1.5">
                      <span className="text-crimson">•</span>
                      <span>
                        <b>Built financial models</b> for 4 M&amp;A deals totaling $1.2B
                      </span>
                    </p>
                    <p className="flex gap-1.5">
                      <span className="text-crimson">•</span>
                      <span>Automated weekly reporting, saving 6 hours a week</span>
                    </p>
                  </div>
                </div>
                <FakeField label="Dates (right side)">Jun 2026 – Aug 2026</FakeField>
              </div>

              {/* live page */}
              <div className="relative h-[340px] overflow-hidden bg-paper-deep/60 px-5 pt-5 sm:h-[460px] sm:px-6 sm:pt-6">
                <div key={templateId} className="cr-in paper-shadow overflow-hidden rounded-sm bg-white">
                  <ScaledSheet resume={resume} clip />
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-paper-deep/90 to-transparent" />
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function FakeField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-[10px] font-medium text-ink-soft">{label}</p>
      <div className="flex h-7 items-center overflow-hidden whitespace-nowrap rounded-md border border-line bg-white px-2 text-[11px] text-ink">{children}</div>
    </div>
  );
}
