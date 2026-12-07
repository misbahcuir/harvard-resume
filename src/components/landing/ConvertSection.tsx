"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, FileUp, ShieldCheck, Sparkles } from "lucide-react";
import clsx from "clsx";
import { useMemo, useRef, useState } from "react";
import { ScaledSheet } from "@/components/resume/ScaledSheet";
import { sampleResume } from "@/lib/sample";

const ease = [0.22, 1, 0.36, 1] as const;
const reveal = (delay = 0) => ({
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { delay, duration: 0.55, ease },
});

const STEPS = [
  { n: "1", title: "Upload your CV", text: "A PDF, Word (.docx) or text file. It is read here on your device." },
  { n: "2", title: "We sort the sections", text: "Education, experience, skills, awards and dates land in the right fields." },
  { n: "3", title: "Pick a template, download", text: "Check the result in the editor, then save it as PDF or Word." },
];

/** "Convert your existing CV to Harvard style": a before/after picture, the steps, and the drop card. */
export function ConvertSection({ onFile }: { onFile: (f: File | null) => void }) {
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const after = useMemo(() => sampleResume("classic", { stable: true }), []);

  return (
    <section id="convert" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6 lg:py-24">
      <motion.div {...reveal()} className="mx-auto max-w-2xl text-center">
        <p className="inline-flex items-center gap-2 rounded-full bg-crimson-soft px-3 py-1 text-xs font-semibold text-crimson">
          <Sparkles size={13} /> Already have a CV?
        </p>
        <h2 className="mt-3 font-hero text-3xl font-bold tracking-[-0.03em] sm:text-[2.6rem] sm:leading-[1.1]">
          Convert your CV to Harvard style
        </h2>
        <p className="mt-3 text-ink-soft">
          Keep everything you already wrote. We read your old CV, sort it into the sections Harvard advisors recommend, and rebuild it
          in a clean one-column layout.
        </p>
      </motion.div>

      <div className="mt-12 grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
        {/* Before → after */}
        <motion.div {...reveal(0.05)} aria-hidden="true">
          <BeforeAfter after={<ScaledSheet resume={after} clip />} />
        </motion.div>

        {/* Steps + drop card */}
        <motion.div {...reveal(0.1)}>
          <ol className="space-y-4">
            {STEPS.map((s) => (
              <li key={s.n} className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink font-hero text-sm font-bold text-white">{s.n}</span>
                <span>
                  <span className="block font-semibold">{s.title}</span>
                  <span className="block text-sm leading-relaxed text-ink-soft">{s.text}</span>
                </span>
              </li>
            ))}
          </ol>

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
              if (f) onFile(f);
            }}
            data-testid="convert-drop"
            className={clsx(
              "mt-8 rounded-[24px] bg-white p-2 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_20px_50px_-22px_rgb(28_25_23/0.22)] ring-1 ring-line/70 transition",
              dragging && "scale-[1.01] ring-2 ring-crimson/50",
            )}
          >
            <div
              className={clsx(
                "flex flex-col items-center gap-4 rounded-[18px] border-[1.5px] border-dashed px-5 py-7 text-center transition sm:flex-row sm:text-left",
                dragging ? "border-crimson/60 bg-crimson-soft/40" : "border-line",
              )}
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-crimson-soft text-crimson">
                <FileUp size={22} />
              </span>
              <span className="flex-1">
                <span className="block font-semibold">Drop your CV here</span>
                <span className="block text-sm text-ink-soft">PDF, Word or .txt, up to 10 MB</span>
              </span>
              <input
                ref={input}
                type="file"
                hidden
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) onFile(f);
                }}
              />
              <button
                onClick={() => input.current?.click()}
                className="inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-crimson px-6 font-semibold text-white shadow-[0_8px_20px_-8px_rgb(165_28_48/0.7)] transition hover:-translate-y-0.5 hover:bg-crimson-dark active:translate-y-0 active:scale-[0.98] sm:w-auto"
              >
                Upload your CV <ArrowUpRight size={17} />
              </button>
            </div>
          </div>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-ink-soft sm:justify-start">
            <ShieldCheck size={13} className="text-emerald-600" /> Free and private. Your file never leaves your device unless you choose AI help.
          </p>
        </motion.div>
      </div>
    </section>
  );
}

/** A typical two-column CV on the left becomes a Harvard-style page on the right. */
function BeforeAfter({ after }: { after: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-[28px] bg-paper-deep/70 p-5 sm:gap-5 sm:p-8">
      {/* Before: a generic designed CV */}
      <div className="relative aspect-[8.5/11] overflow-hidden rounded-md bg-white shadow-md ring-1 ring-black/5">
        <div className="absolute inset-y-0 left-0 w-[36%] bg-[#2f4a6d] p-[8%]">
          <div className="mx-auto aspect-square w-[70%] rounded-full bg-white/30" />
          <div className="mx-auto mt-[14%] h-1.5 w-[80%] rounded-full bg-white/70" />
          <div className="mx-auto mt-[6%] h-1 w-[60%] rounded-full bg-white/40" />
          <div className="mt-[22%] space-y-[10%]">
            {[90, 70, 80, 55].map((w, i) => (
              <div key={i}>
                <div className="h-1 w-[60%] rounded-full bg-white/50" />
                <div className="mt-1 h-1.5 rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-[#f5a524]" style={{ width: `${w}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="absolute inset-y-0 right-0 w-[64%] space-y-[7%] p-[8%]">
          <div className="h-2.5 w-[75%] rounded bg-[#2f4a6d]" />
          <div className="h-1 w-[50%] rounded-full bg-[#f5a524]" />
          {[0, 1, 2].map((k) => (
            <div key={k} className="space-y-1.5 pt-[4%]">
              <div className="h-1.5 w-[45%] rounded-full bg-[#2f4a6d]/70" />
              {[95, 85, 90, 60].map((w, i) => (
                <div key={i} className="h-1 rounded-full bg-black/10" style={{ width: `${w}%` }} />
              ))}
            </div>
          ))}
        </div>
        {/* reading scan */}
        {!reduce && (
          <motion.div
            className="pointer-events-none absolute inset-x-0 h-10 bg-gradient-to-b from-transparent via-crimson/20 to-transparent"
            initial={{ top: "-15%" }}
            animate={{ top: ["-15%", "105%"] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", repeatDelay: 0.4 }}
          />
        )}
      </div>

      {/* arrow */}
      <motion.span
        className="flex h-11 w-11 items-center justify-center rounded-full bg-crimson text-white shadow-[0_8px_20px_-8px_rgb(165_28_48/0.8)] sm:h-12 sm:w-12"
        animate={reduce ? undefined : { x: [0, 4, 0] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
      >
        <ArrowRight size={20} />
      </motion.span>

      {/* After: the real Harvard-style render */}
      <div className="overflow-hidden rounded-md bg-white shadow-lg ring-1 ring-black/5">{after}</div>
    </div>
  );
}
