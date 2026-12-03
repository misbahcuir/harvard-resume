"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Copy, FileUp, Plus, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ScaledSheet } from "@/components/resume/ScaledSheet";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { ImportDialog } from "@/components/ImportDialog";
import { StartDialog } from "@/components/StartDialog";
import { Button, IconButton } from "@/components/ui/primitives";
import { useHydrated, useResumeStore } from "@/lib/store";
import { TEMPLATES, TEMPLATE_LIST } from "@/lib/templates";
import type { Resume, TemplateId } from "@/lib/types";

export default function ResumesPage() {
  const hydrated = useHydrated();
  const router = useRouter();
  const { resumes, setActive, duplicate, remove, importResume } = useResumeStore();
  const [picked, setPicked] = useState<TemplateId | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const open = (id: string) => {
    setActive(id);
    router.push("/editor");
  };

  const onImport = async (file: File) => {
    try {
      const data = JSON.parse(await file.text()) as Resume;
      if (!data.personal || !Array.isArray(data.sections) || !TEMPLATES[data.templateId]) throw new Error("bad file");
      open(importResume(data));
    } catch {
      alert("That file doesn't look like a resume exported from this site.");
    }
  };

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-hero text-4xl font-bold tracking-[-0.03em]">My resumes</h1>
            <p className="mt-2 text-sm text-ink-soft">Saved in this browser only. Clearing your browser data will remove them.</p>
          </div>
          <div className="flex gap-2">
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
            <Button variant="ghost" onClick={() => fileRef.current?.click()} title="Restore a .json backup made with this site">
              <Upload size={16} /> Restore backup
            </Button>
            <Button onClick={() => setImporting(true)}>
              <FileUp size={16} /> Convert my CV
            </Button>
            <Button variant="primary" onClick={() => setChoosing(true)}>
              <Plus size={16} /> New resume
            </Button>
          </div>
        </div>

        {/* Template chooser */}
        <AnimatePresence>
          {choosing && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="mt-8 grid grid-cols-2 gap-4 rounded-2xl border border-line bg-white p-5 sm:grid-cols-3 lg:grid-cols-5">
                {TEMPLATE_LIST.map((t) => (
                  <button key={t.id} onClick={() => setPicked(t.id)} className="group text-left">
                    <div className="rounded-md bg-paper-deep p-3 transition group-hover:bg-crimson-soft">
                      <div className="h-28 rounded-sm bg-white shadow-sm" style={{ fontFamily: "var(--font-display)" }}>
                        <TemplateGlyph id={t.id} />
                      </div>
                    </div>
                    <span className="mt-2 block text-sm font-medium">{t.name}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!hydrated ? (
          <div className="mt-16 text-center text-sm text-ink-soft">Loading…</div>
        ) : resumes.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-dashed border-line bg-white/50 px-6 py-16 text-center">
            <h2 className="font-display text-2xl font-semibold">No resumes yet</h2>
            <p className="mt-2 text-sm text-ink-soft">Create your first one. It takes about ten minutes.</p>
            <Button variant="primary" className="mt-6" onClick={() => setChoosing(true)}>
              <Plus size={16} /> New resume
            </Button>
          </div>
        ) : (
          <motion.div layout className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <AnimatePresence>
              {[...resumes]
                .sort((a, b) => b.updatedAt - a.updatedAt)
                .map((r) => (
                  <motion.div
                    key={r.id}
                    layout
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="group"
                  >
                    <button onClick={() => open(r.id)} className="block w-full rounded-lg bg-paper-deep p-4 transition hover:bg-crimson-soft">
                      <div className="paper-shadow overflow-hidden rounded-sm transition group-hover:-translate-y-1">
                        <ScaledSheet resume={r} clip />
                      </div>
                    </button>
                    <div className="mt-3 flex items-start justify-between gap-2">
                      <button onClick={() => open(r.id)} className="min-w-0 text-left">
                        <span className="block truncate font-medium">{r.personal.fullName || r.name}</span>
                        <span className="text-xs text-ink-soft">
                          {TEMPLATES[r.templateId].name} · edited {new Date(r.updatedAt).toLocaleDateString()}
                        </span>
                      </button>
                      <div className="flex shrink-0">
                        <IconButton label="Duplicate" onClick={() => duplicate(r.id)}>
                          <Copy size={15} />
                        </IconButton>
                        <IconButton
                          label="Delete"
                          className="hover:!bg-red-50 hover:!text-red-700"
                          onClick={() => confirm(`Delete "${r.personal.fullName || r.name}"? This can't be undone.`) && remove(r.id)}
                        >
                          <Trash2 size={15} />
                        </IconButton>
                      </div>
                    </div>
                  </motion.div>
                ))}
            </AnimatePresence>
          </motion.div>
        )}
      </main>
      <SiteFooter />
      <StartDialog templateId={picked} onClose={() => setPicked(null)} />
      <ImportDialog open={importing} onClose={() => setImporting(false)} />
    </>
  );
}

/** Lightweight abstract sketch of each template's layout for the chooser. */
function TemplateGlyph({ id }: { id: TemplateId }) {
  const t = TEMPLATES[id];
  const bar = (w: string, h = 3, dark = false) => <div style={{ width: w, height: h, background: dark ? "#1c1917" : "#d6d0c6", borderRadius: 1 }} />;
  return (
    <div className="flex h-full flex-col gap-1.5 p-3">
      <div className={`flex flex-col gap-1 ${t.nameAlign === "center" ? "items-center" : ""}`}>
        {bar("45%", 5, true)}
        {bar("70%", 2)}
        {t.ruleUnderName && <div className="h-px w-full bg-ink" />}
      </div>
      {[0, 1].map((k) => (
        <div key={k} className="mt-1 flex flex-col gap-1">
          <div className={`flex ${t.heading.align === "center" ? "justify-center" : ""}`}>{bar("30%", 3, true)}</div>
          {t.heading.rule && <div className="-mt-0.5 h-px w-full bg-ink" />}
          {bar("90%", 2)}
          {bar("80%", 2)}
          {bar("85%", 2)}
        </div>
      ))}
    </div>
  );
}
