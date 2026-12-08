"use client";

import { motion } from "framer-motion";
import {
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
  Sparkles,
  Upload,
} from "lucide-react";
import { useLayoutEffect, useState } from "react";
import { ImportDialog } from "@/components/ImportDialog";
import { ConvertSection } from "@/components/landing/ConvertSection";
import { HeroBuilder } from "@/components/landing/HeroBuilder";
import { TemplateGallery } from "@/components/landing/TemplateGallery";
import { SampleResumes } from "@/components/SampleResumes";
import { StartDialog } from "@/components/StartDialog";
import { SupportSection } from "@/components/SupportSection";
import type { TemplateId } from "@/lib/types";
import { reveal } from "@/lib/motion";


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
  // Next.js keeps this page alive (hidden) after navigating away: close dialogs then, so none is stale on return.
  useLayoutEffect(
    () => () => {
      setPicked(null);
      setImporting(false);
      setFile(null);
    },
    [],
  );

  const openWith = (f: File | null) => {
    setFile(f);
    setImporting(true);
  };

  return (
    <main className="flex-1">
      <HeroBuilder onStart={() => setPicked("classic")} />
      <ConvertSection onFile={openWith} />

      <TemplateGallery onUse={(id) => setPicked(id)} />

      <section className="mx-auto max-w-6xl px-4 sm:px-6">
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
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <motion.h2 {...reveal()} className="text-center font-hero text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
          Everything you need to apply
        </motion.h2>
        <motion.p {...reveal(0.05)} className="mx-auto mt-3 max-w-lg text-center text-ink-soft">
          Built around the resume and CV formats Harvard&apos;s career advisors recommend.
        </motion.p>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              {...reveal((i % 4) * 0.05)}
              className="rounded-2xl border border-line bg-white p-4 transition sm:p-5 hover:border-ink/15 hover:shadow-[0_14px_32px_-18px_rgb(28_25_23/0.25)]"
            >
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-paper text-ink">
                  <f.icon size={18} />
                </span>
                <div>
                  <h3 className="font-semibold leading-tight">{f.title}</h3>
                  <p className="text-xs text-ink-soft">{f.tag}</p>
                </div>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-soft sm:mt-3 sm:text-sm">{f.text}</p>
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
