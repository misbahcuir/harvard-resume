"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Download, Eye, FileText, Loader2, PenLine, X } from "lucide-react";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ScaledSheet } from "@/components/resume/ScaledSheet";
import { downloadPdf } from "@/lib/export/download";
import { academicSampleResume, earlyCareerSampleResume, industrySampleResume, researchSampleResume, sampleResume } from "@/lib/sample";
import { useResumeStore } from "@/lib/store";
import { TEMPLATES } from "@/lib/templates";
import type { Resume, TemplateId } from "@/lib/types";

interface Sample {
  key: string;
  title: string;
  who: string;
  templateId: TemplateId;
  kind: "resume" | "cv";
  /** Page count of the downloaded PDF (checked against the real export). */
  pages: number;
  make: (t: TemplateId, o?: { stable?: boolean }) => Resume;
}

const SAMPLES: Sample[] = [
  { key: "graduate", title: "Graduate resume", who: "Recent graduates applying for first jobs and graduate programs", templateId: "classic", kind: "resume", pages: 1, make: sampleResume },
  { key: "industry", title: "Industry resume", who: "Experienced professionals and PhD-to-industry moves", templateId: "modern", kind: "resume", pages: 2, make: industrySampleResume },
  { key: "academic", title: "Academic CV", who: "Fellowships, postdocs and faculty applications", templateId: "scholar", kind: "cv", pages: 4, make: academicSampleResume },
  { key: "early", title: "Early-career CV", who: "Master's graduates, research assistants and PhD applicants", templateId: "garamond", kind: "cv", pages: 2, make: earlyCareerSampleResume },
  { key: "research", title: "Research CV", who: "Postdocs, labs and research positions", templateId: "academic", kind: "cv", pages: 3, make: researchSampleResume },
];

const ease = [0.22, 1, 0.36, 1] as const;

/** Example resumes and CVs as a document viewer: pick one, see its pages, download or open it. */
export function SampleResumes() {
  const router = useRouter();
  const importResume = useResumeStore((s) => s.importResume);
  const [activeKey, setActiveKey] = useState(SAMPLES[0].key);
  const [busy, setBusy] = useState(false);
  const [viewing, setViewing] = useState(false);

  // Stable versions for prerendered previews; fresh copies are made when someone uses one.
  const previews = useMemo(() => Object.fromEntries(SAMPLES.map((s) => [s.key, s.make(s.templateId, { stable: true })])) as Record<string, Resume>, []);
  const s = SAMPLES.find((x) => x.key === activeKey)!;
  const doc = previews[s.key];

  const download = async () => {
    setBusy(true);
    try {
      await downloadPdf({ ...s.make(s.templateId), name: s.title });
    } finally {
      setBusy(false);
    }
  };
  const use = () => {
    importResume({ ...s.make(s.templateId), name: s.title });
    router.push("/editor");
  };

  return (
    <section id="samples" className="scroll-mt-20 bg-white/70 py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.55, ease }}
          className="max-w-2xl"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-crimson">Examples</p>
          <h2 className="mt-3 font-hero text-3xl font-bold tracking-[-0.03em] sm:text-[2.6rem] sm:leading-[1.1]">Sample resumes &amp; CVs</h2>
          <p className="mt-3 text-ink-soft">
            Complete, multi-page examples built on the structure of Harvard&apos;s own samples. Read them, download the PDF, or open one and
            make it yours.
          </p>
        </motion.div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-10">
          {/* Picker */}
          <div role="tablist" aria-label="Sample documents" className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-1 lg:content-start">
            {SAMPLES.map((x) => {
              const on = x.key === activeKey;
              return (
                <button
                  key={x.key}
                  role="tab"
                  aria-selected={on}
                  onClick={() => setActiveKey(x.key)}
                  className={clsx(
                    "group relative w-[260px] shrink-0 snap-start rounded-2xl border p-4 text-left transition sm:w-auto sm:p-5",
                    on ? "border-ink bg-ink text-white shadow-[0_16px_36px_-18px_rgb(28_25_23/0.6)]" : "border-line bg-white hover:-translate-y-0.5 hover:border-ink/25",
                  )}
                >
                  <span className="flex items-start gap-3">
                    <span
                      className={clsx(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                        on ? "bg-white/15 text-white" : "bg-crimson-soft text-crimson",
                      )}
                    >
                      <FileText size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-tight">{x.title}</span>
                      <span className={clsx("mt-1 block text-xs leading-relaxed", on ? "text-white/70" : "text-ink-soft")}>{x.who}</span>
                      <span className={clsx("mt-2 flex flex-wrap gap-1.5 text-[11px] font-medium", on ? "text-white/80" : "text-ink-soft")}>
                        <span className={clsx("rounded-full px-2 py-0.5", on ? "bg-white/10" : "bg-paper")}>{TEMPLATES[x.templateId].name}</span>
                        <span className={clsx("rounded-full px-2 py-0.5", on ? "bg-white/10" : "bg-paper")}>{x.kind === "cv" ? "CV" : "Resume"}</span>
                        <span className={clsx("rounded-full px-2 py-0.5", on ? "bg-white/10" : "bg-paper")}>
                          {x.pages} {x.pages === 1 ? "page" : "pages"}
                        </span>
                      </span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Viewer */}
          <div className="min-w-0 overflow-hidden rounded-[28px] border border-line bg-paper-deep/60">
            <div className="relative h-[460px] overflow-hidden px-6 pt-8 sm:h-[560px] sm:px-14 sm:pt-12">
              <AnimatePresence mode="wait">
                <motion.div
                  key={s.key}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.4, ease }}
                  className="relative isolate mx-auto max-w-[500px]"
                >
                  {/* the sheets behind the first page: one per extra page */}
                  {Array.from({ length: s.pages - 1 }).map((_, i) => (
                    <div
                      key={i}
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-full rounded-sm bg-white shadow-md ring-1 ring-black/5"
                      style={{ transform: `translate(${(i + 1) * 14}px, ${(i + 1) * 12}px)`, zIndex: -1 - i }}
                    />
                  ))}
                  <button onClick={() => setViewing(true)} className="group block w-full text-left" aria-label={`Read all pages of the ${s.title}`}>
                    <div className="paper-shadow relative overflow-hidden rounded-sm bg-white transition duration-300 group-hover:-translate-y-1">
                      <ScaledSheet resume={doc} clip />
                    </div>
                  </button>
                </motion.div>
              </AnimatePresence>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-paper-deep to-transparent" />
            </div>

            <div className="border-t border-line bg-white p-5 sm:p-6">
              <div className="grid gap-2 sm:grid-cols-3">
                <button
                  onClick={use}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-crimson px-4 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-crimson-dark active:translate-y-0 active:scale-[0.98]"
                >
                  <PenLine size={16} /> Open in editor
                </button>
                <button
                  onClick={download}
                  disabled={busy}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line text-sm font-semibold transition hover:-translate-y-0.5 hover:border-ink/25 active:translate-y-0 disabled:opacity-60"
                >
                  {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} Download PDF
                </button>
                <button
                  onClick={() => setViewing(true)}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line text-sm font-semibold transition hover:-translate-y-0.5 hover:border-ink/25 active:translate-y-0"
                >
                  <Eye size={16} /> {s.pages === 1 ? "Read the full page" : `Read all ${s.pages} pages`}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full document reader */}
      <AnimatePresence>
        {viewing && (
          <motion.div
            className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/50 p-4 backdrop-blur-sm sm:p-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setViewing(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={s.title}
              className="w-full max-w-[760px]"
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 16, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-white">
                <p className="font-semibold">{s.title}</p>
                <div className="flex items-center gap-2">
                  <button onClick={download} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3 text-xs font-semibold text-ink">
                    <Download size={14} /> Download PDF
                  </button>
                  <button onClick={use} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-crimson px-3 text-xs font-semibold">
                    <PenLine size={14} /> Open in editor
                  </button>
                  <button onClick={() => setViewing(false)} aria-label="Close" className="rounded-full p-1.5 hover:bg-white/15">
                    <X size={18} />
                  </button>
                </div>
              </div>
              <div className="paper-shadow overflow-hidden rounded-sm bg-white">
                <ScaledSheet resume={doc} showPageBreaks />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
