"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Download,
  FileText,
  FileUp,
  GripVertical,
  Layers,
  LayoutTemplate,
  Lock,
  MonitorSmartphone,
  PenLine,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import clsx from "clsx";
import { useMemo, useRef, useState } from "react";
import { ScaledSheet } from "@/components/resume/ScaledSheet";
import { ImportDialog } from "@/components/ImportDialog";
import { SampleResumes } from "@/components/SampleResumes";
import { SiteFooter } from "@/components/SiteFooter";
import { StartDialog } from "@/components/StartDialog";
import { SupportSection } from "@/components/SupportSection";
import { sampleResume } from "@/lib/sample";
import { TEMPLATE_LIST } from "@/lib/templates";
import type { TemplateId } from "@/lib/types";

const ease = [0.22, 1, 0.36, 1] as const;
const rise = (delay = 0) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.6, ease },
});
const reveal = (delay = 0) => ({
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-40px" },
  transition: { delay, duration: 0.5, ease },
});

/** Per-template look for the cards: a tint and who it suits. */
const TEMPLATE_META: Record<TemplateId, { bestFor: string; tile: string; panel: string; arrow: string }> = {
  classic: { bestFor: "College & internships", tile: "bg-rose-100 text-rose-700", panel: "from-rose-100 to-rose-50", arrow: "bg-rose-100 text-rose-700" },
  scholar: { bestFor: "Humanities CV", tile: "bg-amber-100 text-amber-700", panel: "from-amber-100 to-orange-50", arrow: "bg-amber-100 text-amber-700" },
  garamond: { bestFor: "Social sciences", tile: "bg-violet-100 text-violet-700", panel: "from-violet-100 to-indigo-50", arrow: "bg-violet-100 text-violet-700" },
  academic: { bestFor: "Sciences & research", tile: "bg-sky-100 text-sky-700", panel: "from-sky-100 to-cyan-50", arrow: "bg-sky-100 text-sky-700" },
  modern: { bestFor: "Industry jobs", tile: "bg-emerald-100 text-emerald-700", panel: "from-emerald-100 to-teal-50", arrow: "bg-emerald-100 text-emerald-700" },
};

const STATS = [
  { icon: LayoutTemplate, title: "5 templates", text: "Harvard career-office formats" },
  { icon: Download, title: "PDF + Word", text: "download in one click" },
  { icon: Lock, title: "No sign-up", text: "saved on your device" },
  { icon: Sparkles, title: "Free AI import", text: "from your current CV" },
];

const FEATURES = [
  { icon: Upload, title: "Convert your CV", tag: "Import", text: "Upload a PDF or Word file and we rebuild it in a Harvard template." },
  { icon: LayoutTemplate, title: "Switch templates", tag: "Design", text: "Try every layout instantly. Nothing you typed is lost." },
  { icon: PenLine, title: "Guided sections", tag: "Editor", text: "Education, experience, skills and more, with tips as you go." },
  { icon: MonitorSmartphone, title: "Live preview", tag: "Editor", text: "See the exact page as you type, with page breaks marked." },
  { icon: GripVertical, title: "Drag to reorder", tag: "Editor", text: "Move sections around or hide the ones you don't need." },
  { icon: FileText, title: "PDF download", tag: "Export", text: "Crisp, selectable text that applicant tracking systems can read." },
  { icon: Download, title: "Word download", tag: "Export", text: "An editable .docx with the same layout and fonts." },
  { icon: Layers, title: "Several versions", tag: "Library", text: "Keep a resume per job, duplicate and tailor in seconds." },
];

export function Landing() {
  const [picked, setPicked] = useState<TemplateId | null>(null);
  const [importing, setImporting] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const samples = useMemo(() => Object.fromEntries(TEMPLATE_LIST.map((t) => [t.id, sampleResume(t.id, { stable: true })])), []);

  const openWith = (f: File | null) => {
    setFile(f);
    setImporting(true);
  };

  return (
    <main className="flex-1">
      {/* ───────────── Hero ───────────── */}
      <section className="relative overflow-hidden">
        <div className="hero-wash pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-14 text-center sm:px-6 sm:pt-20">
          <motion.p {...rise(0)} className="inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-3 py-1 text-xs font-medium text-ink-soft shadow-sm">
            <ShieldCheck size={13} className="text-crimson" /> Free · No account · Your data stays on your device
          </motion.p>

          <motion.h1
            {...rise(0.08)}
            className="mx-auto mt-6 max-w-4xl font-hero text-[2.9rem] font-bold leading-[1.04] tracking-[-0.04em] text-ink sm:text-7xl"
          >
            Your resume.
            <br />
            <span className="text-crimson">Harvard style.</span>
          </motion.h1>

          <motion.p {...rise(0.16)} className="mx-auto mt-5 max-w-xl text-base text-ink-soft sm:text-lg">
            Upload your current CV or start fresh, pick a Harvard-style template, and download a polished PDF or Word file.
          </motion.p>

          {/* Upload card */}
          <motion.div {...rise(0.24)} className="mx-auto mt-10 max-w-2xl">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) openWith(f);
              }}
              className={clsx(
                "rounded-[28px] bg-white p-2 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_24px_60px_-20px_rgb(28_25_23/0.18)] ring-1 ring-line/70 transition",
                dragging && "scale-[1.01] ring-2 ring-crimson/50",
              )}
            >
              <div
                className={clsx(
                  "flex flex-col items-center rounded-[22px] border-[1.5px] border-dashed px-6 py-10 transition sm:py-12",
                  dragging ? "border-crimson/60 bg-crimson-soft/40" : "border-line",
                )}
              >
                <UploadArt active={dragging} />
                <input
                  ref={input}
                  type="file"
                  hidden
                  accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) openWith(f);
                  }}
                />
                <button
                  onClick={() => input.current?.click()}
                  className="mt-6 inline-flex h-14 items-center gap-2.5 rounded-2xl bg-crimson px-7 text-lg font-semibold text-white shadow-[0_8px_20px_-8px_rgb(165_28_48/0.7)] transition hover:bg-crimson-dark active:scale-[0.98]"
                >
                  <FileUp size={20} /> Upload your CV
                </button>
                <p className="mt-3 text-sm text-ink-soft">PDF, Word or .txt · or drop it anywhere on this card</p>
                <div className="my-5 flex w-full max-w-xs items-center gap-3 text-xs uppercase tracking-widest text-ink-soft/70">
                  <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
                </div>
                <button
                  onClick={() => setPicked("classic")}
                  className="group inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold text-ink transition hover:bg-paper"
                >
                  Start from scratch <ArrowRight size={15} className="transition group-hover:translate-x-0.5" />
                </button>
                <p className="mt-5 text-center text-xs text-ink-soft">
                  <ShieldCheck size={13} className="-mt-0.5 mr-1 inline text-emerald-600" />
                  Free, no sign-up. Your file is read on your device.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ───────────── Build from scratch ───────────── */}
      <section id="templates" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-6 sm:px-6">
        <motion.div {...reveal()} className="mb-8 flex flex-col items-center gap-5 text-center md:flex-row md:items-end md:justify-between md:text-left">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-crimson-soft px-3 py-1 text-xs font-semibold text-crimson">
              <PenLine size={13} /> No CV yet? No problem
            </p>
            <h2 className="mt-3 font-hero text-3xl font-bold tracking-[-0.03em] sm:text-4xl">Build it from scratch</h2>
            <p className="mt-2 text-ink-soft">
              Choose one of five Harvard-style templates and fill in guided sections step by step. You can switch templates any time
              without losing a word.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap justify-center gap-3">
            <button
              onClick={() => setPicked("classic")}
              className="inline-flex h-12 items-center gap-2 rounded-2xl bg-ink px-6 font-semibold text-white transition hover:bg-ink/90 active:scale-[0.98]"
            >
              <PenLine size={17} /> Start from the beginning
            </button>
          </div>
        </motion.div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-ink-soft">Or pick a template to start with</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {TEMPLATE_LIST.map((t, i) => {
            const m = TEMPLATE_META[t.id];
            return (
              <motion.button
                key={t.id}
                type="button"
                {...reveal(i * 0.06)}
                onClick={() => setPicked(t.id)}
                className="group rounded-2xl border border-line bg-white p-3 text-left shadow-[0_1px_2px_rgb(0_0_0/0.03)] transition hover:-translate-y-1 hover:shadow-[0_18px_40px_-18px_rgb(28_25_23/0.25)]"
              >
                <div className="flex items-start gap-3 px-1 pb-3 pt-1">
                  <span className={clsx("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", m.tile)}>
                    <FileText size={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-tight">{t.name}</span>
                    <span className="block text-xs leading-snug text-ink-soft">{m.bestFor}</span>
                  </span>
                  <span className={clsx("flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition group-hover:rotate-[-45deg]", m.arrow)}>
                    <ArrowRight size={15} />
                  </span>
                </div>
                <div className={clsx("relative h-44 overflow-hidden rounded-xl bg-gradient-to-br px-5 pt-5", m.panel)}>
                  <div className="paper-shadow mx-auto w-[82%] origin-top overflow-hidden rounded-sm transition duration-300 group-hover:-translate-y-1.5 group-hover:rotate-[-1.5deg]">
                    <ScaledSheet resume={samples[t.id]} clip />
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Stats strip */}
        <motion.div {...reveal(0.1)} className="mt-4 grid grid-cols-2 gap-y-5 rounded-2xl border border-line bg-white px-5 py-5 md:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.title} className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-crimson-soft text-crimson">
                <s.icon size={18} />
              </span>
              <span>
                <span className="block font-semibold leading-tight">{s.title}</span>
                <span className="block text-xs text-ink-soft">{s.text}</span>
              </span>
            </div>
          ))}
        </motion.div>
      </section>

      {/* ───────────── Features ───────────── */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <motion.h2 {...reveal()} className="text-center font-hero text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
          Everything you need to apply
        </motion.h2>
        <motion.p {...reveal(0.05)} className="mx-auto mt-3 max-w-lg text-center text-ink-soft">
          Built around the resume and CV formats Harvard&apos;s career advisors recommend.
        </motion.p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              {...reveal((i % 4) * 0.05)}
              className="rounded-2xl border border-line bg-white p-5 transition hover:border-ink/15 hover:shadow-[0_14px_32px_-18px_rgb(28_25_23/0.25)]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-paper text-ink">
                  <f.icon size={18} />
                </span>
                <span>
                  <span className="block font-semibold leading-tight">{f.title}</span>
                  <span className="block text-xs text-ink-soft">{f.tag}</span>
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">{f.text}</p>
            </motion.div>
          ))}
        </div>

        <motion.div {...reveal()} className="mt-12 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => openWith(null)}
            className="inline-flex h-12 items-center gap-2 rounded-2xl bg-crimson px-6 font-semibold text-white transition hover:bg-crimson-dark"
          >
            <FileUp size={18} /> Upload your CV
          </button>
          <button
            onClick={() => setPicked("classic")}
            className="inline-flex h-12 items-center gap-2 rounded-2xl border border-line bg-white px-6 font-semibold transition hover:border-ink/25"
          >
            Start from scratch <ArrowUpRight size={17} />
          </button>
        </motion.div>
      </section>

      <SampleResumes />
      <SupportSection />
      <SiteFooter />

      <StartDialog templateId={picked} onClose={() => setPicked(null)} />
      <ImportDialog
        open={importing}
        file={file}
        onClose={() => {
          setImporting(false);
          setFile(null);
        }}
      />
    </main>
  );
}

/** Two stacked pages with an upload badge, like a file waiting to be dropped. */
function UploadArt({ active }: { active: boolean }) {
  return (
    <motion.div className="relative h-24 w-28" animate={active ? { y: -6, scale: 1.05 } : { y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 18 }}>
      <div className="absolute left-3 top-2 h-[84px] w-[66px] -rotate-6 rounded-lg border border-line bg-paper shadow-sm" />
      <div className="absolute left-8 top-0 h-[88px] w-[70px] rotate-3 rounded-lg border border-line bg-white p-2.5 shadow-md">
        <div className="h-1.5 w-8 rounded-full bg-crimson/80" />
        <div className="mt-2 space-y-1.5">
          {[100, 85, 92, 70, 80].map((w, i) => (
            <div key={i} className="h-1 rounded-full bg-ink/10" style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
      <motion.span
        className="absolute -bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full bg-crimson text-white shadow-lg ring-4 ring-white"
        animate={{ y: [0, -3, 0] }}
        transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
      >
        <ArrowUpRight size={17} className="-rotate-45" />
      </motion.span>
    </motion.div>
  );
}
