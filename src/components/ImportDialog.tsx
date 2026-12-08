"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowRight, CheckCircle2, FileUp, Loader2, Lock, Sparkles } from "lucide-react";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/primitives";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { useResumeStore } from "@/lib/store";
import { TEMPLATE_LIST } from "@/lib/templates";
import type { Resume, TemplateId } from "@/lib/types";
import type { ImportSummary } from "@/lib/import/parse";
import type { CvLine } from "@/lib/import/extract";

type Review = { kind: "review"; resume: Resume; summary: ImportSummary; lines: CvLine[]; ai: "idle" | "working" | "done" | "failed"; aiMessage?: string };
type Step = { kind: "pick" } | { kind: "reading"; file: string } | Review | { kind: "error"; message: string };

function summarise(resume: Resume): ImportSummary {
  return {
    name: resume.personal.fullName,
    lineCount: 0,
    sections: resume.sections.map((s) => ({ title: s.title, type: s.type, count: s.type === "text" ? 1 : s.items.length })),
  };
}

const MAX_BYTES = 10 * 1024 * 1024;

/** Upload an existing CV (PDF / Word / text), read it in the browser and turn it into a resume. */
export function ImportDialog({ open, onClose, file }: { open: boolean; onClose: () => void; file?: File | null }) {
  const router = useRouter();
  const importResume = useResumeStore((s) => s.importResume);
  const [step, setStep] = useState<Step>({ kind: "pick" });
  const [templateId, setTemplateId] = useState<TemplateId>("classic");
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [aiEnabled, setAiEnabled] = useState(false);
  // AI conversions left today for this visitor (the server enforces the limit)
  const [aiQuota, setAiQuota] = useState<{ remaining: number; perDay: number } | null>(null);

  // A file dropped on the landing page's upload card is read straight away.
  const handled = useRef<File | null>(null);
  useEffect(() => {
    if (open && file && handled.current !== file) {
      handled.current = file;
      void handle(file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, file]);

  // Ask the server once whether the optional AI step is configured (GROQ_API_KEY set).
  useEffect(() => {
    if (!open || aiEnabled) return;
    fetch("/api/parse-cv")
      .then((r) => (r.ok ? r.json() : { enabled: false }))
      .then((d: { enabled?: boolean; remaining?: number; perDay?: number }) => {
        setAiEnabled(!!d.enabled);
        if (typeof d.remaining === "number" && typeof d.perDay === "number") setAiQuota({ remaining: d.remaining, perDay: d.perDay });
      })
      .catch(() => setAiEnabled(false));
  }, [open, aiEnabled]);

  const close = () => {
    onClose();
    setTimeout(() => setStep({ kind: "pick" }), 250);
  };

  async function handle(file: File) {
    if (file.size > MAX_BYTES) return setStep({ kind: "error", message: "That file is larger than 10 MB." });
    if (!/\.(pdf|docx|txt)$/i.test(file.name)) {
      return setStep({
        kind: "error",
        message: /\.doc$/i.test(file.name)
          ? "Old .doc files can't be read. Open it in Word and use Save As → .docx or PDF, then upload again."
          : "Please upload a PDF, Word (.docx) or plain-text file.",
      });
    }
    setStep({ kind: "reading", file: file.name });
    try {
      const [{ extractLines }, { parseCv }] = await Promise.all([import("@/lib/import/extract"), import("@/lib/import/parse")]);
      const lines = await extractLines(file);
      if (lines.length < 3) {
        return setStep({
          kind: "error",
          message: "We couldn't find any text in this file. It may be a scanned image. Try exporting your CV from Word or Google Docs as a PDF.",
        });
      }
      const { resume, summary } = parseCv(lines, templateId, file.name);
      setStep({ kind: "review", resume, summary, lines, ai: "idle" });
    } catch (e) {
      console.error(e);
      setStep({ kind: "error", message: "Sorry, we couldn't read that file. Is it password-protected or damaged?" });
    }
  }

  async function improveWithAi() {
    if (step.kind !== "review") return;
    const current = step;
    try {
      const [{ chunksForAi }, { aiToResumeParts, mergeWithRules }] = await Promise.all([import("@/lib/import/parse"), import("@/lib/import/ai-schema")]);
      // Long CVs go in 2–3 parts cut at section boundaries: smaller requests are far more reliable.
      const chunks = chunksForAi(current.lines);
      const aiSections: Resume["sections"] = [];
      let personal: Resume["personal"] | null = null;
      let failed = 0;
      let rateLimited = false;
      let dailyLimit = false;

      for (let i = 0; i < chunks.length; i++) {
        setStep({ ...current, ai: "working", aiMessage: chunks.length > 1 ? `Part ${i + 1} of ${chunks.length}` : undefined });
        const res = await fetch("/api/parse-cv", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: chunks[i].text, headings: chunks[i].headings, continued: i > 0 }),
        });
        const data = (await res.json().catch(() => ({}))) as { cv?: unknown; error?: string; remaining?: number; perDay?: number };
        if (typeof data.remaining === "number") setAiQuota((q) => (q ? { ...q, remaining: data.remaining! } : q));
        if (!res.ok || !data.cv) {
          failed++;
          if (data.error === "daily_limit") {
            dailyLimit = true;
            setAiQuota((q) => (q ? { ...q, remaining: 0 } : q));
            break;
          }
          if (data.error === "rate_limited") {
            rateLimited = true;
            break;
          }
          continue;
        }
        const parts = aiToResumeParts(data.cv);
        if (i === 0) personal = parts.personal;
        aiSections.push(...parts.sections);
      }

      if (!aiSections.length) {
        const aiMessage = dailyLimit
          ? `You've used today's ${aiQuota?.perDay ?? 5} free AI conversions. Your CV was still read with the standard method below, and AI will be available again tomorrow.`
          : rateLimited
          ? "The free AI limit has been reached for now. Your CV was still read with the standard method below."
          : "The AI couldn't process this CV right now. Your CV was still read with the standard method below.";
        return setStep({ ...current, ai: "failed", aiMessage });
      }

      // Put back anything the AI dropped (or any part that failed), so the result is never worse than the standard reading.
      const { sections } = mergeWithRules(aiSections, current.resume.sections);
      // Keep anything the AI missed in the header from the standard reading
      const merged = { ...current.resume.personal };
      if (personal) for (const k of Object.keys(personal) as (keyof typeof personal)[]) if (personal[k]) merged[k] = personal[k];
      const resume: Resume = { ...current.resume, personal: merged, sections, name: merged.fullName ? `${merged.fullName} (imported)` : current.resume.name };
      setStep({
        ...current,
        resume,
        summary: summarise(resume),
        ai: "done",
        aiMessage: failed ? "Part of the CV couldn't be improved by AI, so those sections use the standard reading." : undefined,
      });
    } catch {
      setStep({ ...current, ai: "failed", aiMessage: "We couldn't reach the AI service. Your CV was still read with the standard method below." });
    }
  }

  function create() {
    if (step.kind !== "review") return;
    importResume({ ...step.resume, templateId });
    close();
    router.push("/editor");
  }

  return (
    <BottomSheet
      open={open}
      onClose={close}
      wide
      eyebrow="Convert your CV"
      title="Upload your current CV"
      description="We'll read it and rebuild it in a Harvard-style template. You can edit everything afterwards."
    >
            <AnimatePresence mode="wait">
              {step.kind === "pick" && (
                <motion.div key="pick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <input
                    ref={input}
                    type="file"
                    accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                    hidden
                    data-testid="cv-file-input"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) handle(f);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => input.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      const f = e.dataTransfer.files?.[0];
                      if (f) handle(f);
                    }}
                    className={clsx(
                      "flex w-full flex-col items-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition",
                      dragging ? "border-crimson bg-crimson-soft/60" : "border-line hover:border-crimson/60 hover:bg-paper",
                    )}
                  >
                    <motion.span animate={dragging ? { y: -4, scale: 1.08 } : { y: 0, scale: 1 }} className="flex h-12 w-12 items-center justify-center rounded-full bg-crimson-soft text-crimson">
                      <FileUp size={22} />
                    </motion.span>
                    <span className="mt-3 font-medium">Drop your CV here, or click to browse</span>
                    <span className="mt-1 text-xs text-ink-soft">PDF, Word (.docx) or .txt, up to 10 MB</span>
                  </button>
                  <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-ink-soft">
                    <Lock size={12} /> Your file is read on your device. It is never uploaded.
                  </p>
                </motion.div>
              )}

              {step.kind === "reading" && (
                <motion.div key="reading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center py-12 text-center">
                  <Loader2 className="animate-spin text-crimson" size={28} />
                  <p className="mt-4 font-medium">Reading {step.file}…</p>
                  <p className="mt-1 text-sm text-ink-soft">Finding your education, experience and skills</p>
                </motion.div>
              )}

              {step.kind === "error" && (
                <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                    <AlertCircle size={18} className="mt-0.5 shrink-0" />
                    <p>{step.message}</p>
                  </div>
                  <Button className="mt-4 w-full" onClick={() => setStep({ kind: "pick" })}>
                    Try another file
                  </Button>
                </motion.div>
              )}

              {step.kind === "review" && (
                <motion.div key="review" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="flex items-center gap-2 font-medium text-emerald-900">
                      {step.ai === "done" ? <Sparkles size={18} /> : <CheckCircle2 size={18} />}
                      {step.ai === "done" ? "Improved with AI: " : ""}Found {step.summary.sections.length} {step.summary.sections.length === 1 ? "section" : "sections"}
                      {step.summary.name ? ` for ${step.summary.name}` : ""}
                    </p>
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {step.summary.sections.map((s, i) => (
                        <li key={i} className="rounded-full bg-white px-2.5 py-0.5 text-xs text-emerald-900 ring-1 ring-emerald-200">
                          {s.title}
                          {s.type !== "text" && <span className="text-emerald-700/70"> · {s.count}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {step.ai === "done" && step.aiMessage && (
                    <p className="mt-3 flex gap-2 text-xs text-ink-soft">
                      <AlertCircle size={14} className="mt-0.5 shrink-0 text-amber-600" /> {step.aiMessage}
                    </p>
                  )}

                  {aiEnabled && step.ai !== "done" && (
                    <div className="mt-3 rounded-xl border border-line bg-paper/60 p-4">
                      {step.ai === "failed" ? (
                        <p className="flex gap-2 text-sm text-ink-soft">
                          <AlertCircle size={16} className="mt-0.5 shrink-0 text-amber-600" /> {step.aiMessage}
                        </p>
                      ) : (
                        <div className="flex items-start gap-3">
                          <Sparkles size={18} className="mt-0.5 shrink-0 text-crimson" />
                          <div className="flex-1">
                            <p className="text-sm font-medium">Want a more accurate result?</p>
                            <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                              Free AI can sort tricky layouts better. Only the text of your CV is sent (not the file), to Groq, which says it
                              doesn&apos;t train on it.
                            </p>
                            {step.ai === "working" && <p className="mt-2 text-xs text-ink-soft">Long CVs can take up to a minute on the free plan.</p>}
                            {aiQuota && step.ai !== "working" && (
                              <p className="mt-2 text-xs font-medium text-ink-soft">
                                {aiQuota.remaining > 0
                                  ? `${aiQuota.remaining} of ${aiQuota.perDay} free AI conversions left today`
                                  : `You've used today's ${aiQuota.perDay} free AI conversions. Try again tomorrow.`}
                              </p>
                            )}
                            <Button size="sm" className="mt-3" onClick={improveWithAi} disabled={step.ai === "working" || aiQuota?.remaining === 0}>
                              {step.ai === "working" ? (
                                <>
                                  <Loader2 size={14} className="animate-spin" /> Improving{step.aiMessage ? `: ${step.aiMessage}` : "…"}
                                </>
                              ) : (
                                <>
                                  <Sparkles size={14} /> Improve with AI
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <p className="mb-2 mt-5 text-xs font-medium uppercase tracking-widest text-ink-soft">Choose a template</p>
                  <div className="grid grid-cols-5 gap-2">
                    {TEMPLATE_LIST.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setTemplateId(t.id)}
                        className={clsx(
                          "rounded-lg border-2 px-1 py-2 text-xs font-medium transition",
                          templateId === t.id ? "border-crimson bg-crimson-soft text-crimson" : "border-line hover:border-ink/30",
                        )}
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>

                  <p className="mt-4 text-xs leading-relaxed text-ink-soft">
                    Automatic reading isn&apos;t perfect. After this you&apos;ll land in the editor, where you can check each section and fix
                    anything that landed in the wrong place.
                  </p>
                  <div className="mt-5 flex gap-2">
                    <Button className="flex-1" onClick={() => setStep({ kind: "pick" })}>
                      Use another file
                    </Button>
                    <Button variant="primary" className="flex-1" onClick={create}>
                      Open in editor <ArrowRight size={16} />
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
    </BottomSheet>
  );
}
