"use client";

import { motion } from "framer-motion";
import { Download, Eye, Loader2, PenLine, X } from "lucide-react";
import clsx from "clsx";
import { AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ScaledSheet } from "@/components/resume/ScaledSheet";
import { downloadPdf } from "@/lib/export/download";
import { academicSampleResume, sampleResume } from "@/lib/sample";
import { useResumeStore } from "@/lib/store";
import { TEMPLATES } from "@/lib/templates";
import type { Resume, TemplateId } from "@/lib/types";

interface Sample {
  key: string;
  title: string;
  who: string;
  templateId: TemplateId;
  kind: "resume" | "cv";
}

const SAMPLES: Sample[] = [
  { key: "college", title: "Undergraduate resume", who: "Internships, first jobs, college applications", templateId: "classic", kind: "resume" },
  { key: "industry", title: "Industry resume", who: "Finance, consulting, tech and PhD-to-industry", templateId: "modern", kind: "resume" },
  { key: "humanities", title: "Humanities & social science CV", who: "PhD applications, fellowships, faculty jobs", templateId: "scholar", kind: "cv" },
  { key: "research", title: "Research CV", who: "Postdocs, labs and research positions", templateId: "academic", kind: "cv" },
];

const ease = [0.22, 1, 0.36, 1] as const;

/** Example resumes and CVs people can preview, download as PDF, or open in the editor. */
export function SampleResumes() {
  const router = useRouter();
  const importResume = useResumeStore((s) => s.importResume);
  const [busy, setBusy] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Sample | null>(null);

  // Stable versions for prerendered previews; fresh copies are made when someone uses one.
  const previews = useMemo(
    () =>
      Object.fromEntries(
        SAMPLES.map((s) => [s.key, s.kind === "cv" ? academicSampleResume(s.templateId, { stable: true }) : sampleResume(s.templateId, { stable: true })]),
      ) as Record<string, Resume>,
    [],
  );
  const fresh = (s: Sample) => (s.kind === "cv" ? academicSampleResume(s.templateId) : sampleResume(s.templateId));

  const download = async (s: Sample) => {
    setBusy(s.key);
    try {
      await downloadPdf({ ...fresh(s), name: s.title });
    } finally {
      setBusy(null);
    }
  };

  const use = (s: Sample) => {
    importResume({ ...fresh(s), name: s.title });
    router.push("/editor");
  };

  return (
    <section id="samples" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-20 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.5, ease }}
        className="text-center"
      >
        <p className="inline-flex items-center gap-2 rounded-full bg-crimson-soft px-3 py-1 text-xs font-semibold text-crimson">
          <Eye size={13} /> See what great looks like
        </p>
        <h2 className="mt-3 font-hero text-3xl font-bold tracking-[-0.03em] sm:text-4xl">Sample resumes & CVs</h2>
        <p className="mx-auto mt-3 max-w-xl text-ink-soft">
          Real-looking examples in the Harvard style. Download the PDF to see the finished result, or open one in the editor and make it
          yours.
        </p>
      </motion.div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {SAMPLES.map((s, i) => (
          <motion.article
            key={s.key}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ delay: i * 0.06, duration: 0.5, ease }}
            className="group flex flex-col rounded-2xl border border-line bg-white p-3 transition hover:shadow-[0_18px_40px_-18px_rgb(28_25_23/0.25)]"
          >
            <button
              type="button"
              onClick={() => setViewing(s)}
              className="relative h-60 overflow-hidden rounded-xl bg-paper-deep px-4 pt-4 text-left"
              aria-label={`Preview the ${s.title}`}
            >
              <div className="paper-shadow overflow-hidden rounded-sm transition duration-300 group-hover:-translate-y-1">
                <ScaledSheet resume={previews[s.key]} clip />
              </div>
              <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-gradient-to-t from-ink/60 to-transparent pb-3 pt-10 text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100">
                <Eye size={14} /> Preview full page
              </span>
            </button>
            <div className="flex flex-1 flex-col px-1 pt-3">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-ink-soft">
                {TEMPLATES[s.templateId].name} template · {s.kind === "cv" ? "CV" : "Resume"}
              </span>
              <h3 className="mt-1 font-semibold leading-tight">{s.title}</h3>
              <p className="mt-1 flex-1 text-xs leading-relaxed text-ink-soft">{s.who}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  onClick={() => download(s)}
                  disabled={busy === s.key}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-line text-xs font-semibold transition hover:border-ink/25 disabled:opacity-60"
                >
                  {busy === s.key ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />} PDF
                </button>
                <button
                  onClick={() => use(s)}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-crimson text-xs font-semibold text-white transition hover:bg-crimson-dark"
                >
                  <PenLine size={14} /> Use this
                </button>
              </div>
            </div>
          </motion.article>
        ))}
      </div>

      {/* Full-page preview */}
      <AnimatePresence>
        {viewing && (
          <motion.div
            className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/50 p-4 backdrop-blur-sm sm:p-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setViewing(null)}
          >
            <motion.div
              className="w-full max-w-[760px]"
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 16, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between gap-3 text-white">
                <p className="font-semibold">{viewing.title}</p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => download(viewing)}
                    className={clsx("inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3 text-xs font-semibold text-ink")}
                  >
                    <Download size={14} /> Download PDF
                  </button>
                  <button onClick={() => use(viewing)} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-crimson px-3 text-xs font-semibold">
                    <PenLine size={14} /> Use this
                  </button>
                  <button onClick={() => setViewing(null)} aria-label="Close preview" className="rounded-full p-1.5 hover:bg-white/15">
                    <X size={18} />
                  </button>
                </div>
              </div>
              <div className="paper-shadow overflow-hidden rounded-sm bg-white">
                <ScaledSheet resume={previews[viewing.key]} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
