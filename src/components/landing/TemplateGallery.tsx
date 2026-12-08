"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, PenLine } from "lucide-react";
import clsx from "clsx";
import { useMemo, useState } from "react";
import { ScaledSheet } from "@/components/resume/ScaledSheet";
import { researchSampleResume, sampleResume } from "@/lib/sample";
import { TEMPLATE_LIST, TEMPLATES, type FontKey } from "@/lib/templates";
import type { Resume, TemplateId } from "@/lib/types";

const ease = [0.22, 1, 0.36, 1] as const;

/** What each template is for, and its accent tint. */
const META: Record<TemplateId, { bestFor: string; dot: string; wash: string; uses: string[] }> = {
  classic: {
    bestFor: "College students & internships",
    dot: "bg-rose-500",
    wash: "from-rose-100/80 to-paper",
    uses: ["Internship and first-job applications", "Graduate school applications", "One-page undergraduate resumes"],
  },
  scholar: {
    bestFor: "Humanities CVs",
    dot: "bg-amber-500",
    wash: "from-amber-100/80 to-paper",
    uses: ["PhD and fellowship applications", "Faculty job market", "Long publication and teaching lists"],
  },
  garamond: {
    bestFor: "Social science CVs",
    dot: "bg-stone-500",
    wash: "from-stone-200/80 to-paper",
    uses: ["Policy and research roles", "Postdoc applications", "CVs with works in progress"],
  },
  academic: {
    bestFor: "Sciences & research",
    dot: "bg-sky-500",
    wash: "from-sky-100/80 to-paper",
    uses: ["Lab and research positions", "Postdocs in the sciences", "Grants, posters and publications"],
  },
  modern: {
    bestFor: "Industry jobs",
    dot: "bg-emerald-500",
    wash: "from-emerald-100/80 to-paper",
    uses: ["Tech, finance and consulting", "PhD-to-industry moves", "Dense two-page resumes"],
  },
};

const FONT_NAME: Record<FontKey, string> = {
  carlito: "Calibri style",
  tinos: "Times New Roman style",
  garamond: "Garamond",
  arimo: "Arial style",
};

/** Resume templates show the undergraduate sample; CV templates show the research CV. */
const CV_TEMPLATES: TemplateId[] = ["scholar", "garamond", "academic"];

export function TemplateGallery({ onUse }: { onUse: (id: TemplateId) => void }) {
  const [active, setActive] = useState<TemplateId>("classic");
  const previews = useMemo(
    () =>
      Object.fromEntries(
        TEMPLATE_LIST.map((t) => [t.id, CV_TEMPLATES.includes(t.id) ? researchSampleResume(t.id, { stable: true }) : sampleResume(t.id, { stable: true })]),
      ) as Record<TemplateId, Resume>,
    [],
  );
  const t = TEMPLATES[active];
  const m = META[active];
  const traits = [
    FONT_NAME[t.font],
    `${t.heading.align === "center" ? "Centered" : "Left-aligned"} ${t.heading.uppercase ? "capital" : "title-case"} headings`,
    t.heading.rule ? "Rule under each heading" : t.ruleUnderName ? "Rule under the name" : "No rules, pure type",
    `${t.margin === 1 ? "1-inch" : "Narrow"} margins`,
  ];

  return (
    <section id="templates" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.55, ease }}
        className="flex flex-col items-center gap-5 text-center md:flex-row md:items-end md:justify-between md:text-left"
      >
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-crimson">Five templates</p>
          <h2 className="mt-3 font-hero text-3xl font-bold tracking-[-0.03em] sm:text-[2.6rem] sm:leading-[1.1]">Choose your Harvard‑style template</h2>
          <p className="mt-3 text-ink-soft">Every template is modeled on a Harvard career-office example. Switch at any time without losing a word.</p>
        </div>
        <button
          onClick={() => onUse("classic")}
          className="inline-flex h-12 shrink-0 items-center gap-2 rounded-2xl bg-ink px-6 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-ink/90 active:translate-y-0 active:scale-[0.98]"
        >
          <PenLine size={17} /> Start a blank resume
        </button>
      </motion.div>

      {/* Thumbnail strip */}
      <div role="tablist" aria-label="Templates" className="no-scrollbar -mx-4 mt-8 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:mt-10 sm:grid sm:grid-cols-5 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0">
        {TEMPLATE_LIST.map((tpl) => {
          const on = tpl.id === active;
          return (
            <button
              key={tpl.id}
              role="tab"
              aria-selected={on}
              onClick={() => setActive(tpl.id)}
              className={clsx(
                "group w-[136px] shrink-0 snap-start rounded-xl border-2 p-1.5 text-left transition sm:w-auto sm:rounded-2xl sm:p-2",
                on ? "border-crimson bg-white shadow-[0_12px_30px_-16px_rgb(165_28_48/0.5)]" : "border-transparent bg-white/60 hover:-translate-y-0.5 hover:bg-white",
              )}
            >
              <div className="aspect-[8.5/7] overflow-hidden rounded-md bg-paper-deep/70 px-2 pt-2 sm:rounded-lg sm:px-3 sm:pt-3">
                <div className="overflow-hidden rounded-[2px] shadow-sm transition duration-300 group-hover:-translate-y-0.5">
                  <ScaledSheet resume={previews[tpl.id]} clip />
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1.5 px-0.5 sm:px-1">
                <span className={clsx("h-2 w-2 shrink-0 rounded-full", META[tpl.id].dot)} />
                <span className={clsx("truncate text-xs font-semibold sm:text-sm", on && "text-crimson")}>{tpl.name}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Showcase panel */}
      <div className="mt-6 overflow-hidden rounded-[28px] border border-line bg-white">
        <div className="grid lg:grid-cols-[0.85fr_1.15fr]">
          <div className="flex flex-col p-6 sm:p-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3, ease }}
                className="flex flex-1 flex-col"
              >
                <p className="flex items-center gap-2 text-sm font-medium text-ink-soft">
                  <span className={clsx("h-2.5 w-2.5 rounded-full", m.dot)} /> {m.bestFor}
                </p>
                <h3 className="mt-2 font-hero text-4xl font-bold tracking-[-0.03em]">{t.name}</h3>
                <p className="mt-3 leading-relaxed text-ink-soft">{t.description}</p>

                <p className="mt-7 text-xs font-semibold uppercase tracking-widest text-ink-soft">Typography</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {traits.map((x) => (
                    <span key={x} className="rounded-full border border-line bg-paper px-3 py-1 text-xs font-medium text-ink">
                      {x}
                    </span>
                  ))}
                </div>

                <p className="mt-7 text-xs font-semibold uppercase tracking-widest text-ink-soft">Best for</p>
                <ul className="mt-3 space-y-2">
                  {m.uses.map((u) => (
                    <li key={u} className="flex items-center gap-2.5 text-sm">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-crimson-soft text-crimson">
                        <Check size={12} strokeWidth={3} />
                      </span>
                      {u}
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-8">
                  <button
                    onClick={() => onUse(active)}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-crimson px-6 font-semibold text-white shadow-[0_8px_20px_-8px_rgb(165_28_48/0.7)] transition hover:-translate-y-0.5 hover:bg-crimson-dark active:translate-y-0 active:scale-[0.98] sm:w-auto"
                  >
                    Use the {t.name} template <ArrowRight size={17} />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className={clsx("relative h-[420px] overflow-hidden bg-gradient-to-br px-6 pt-8 transition-colors duration-500 sm:h-[560px] sm:px-14 sm:pt-12", m.wash)}>
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.4, ease }}
                className="paper-shadow mx-auto max-w-[520px] overflow-hidden rounded-sm bg-white"
              >
                <ScaledSheet resume={previews[active]} clip />
              </motion.div>
            </AnimatePresence>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white/90 to-transparent" />
          </div>
        </div>
      </div>
    </section>
  );
}
