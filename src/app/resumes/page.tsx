"use client";

import { Copy, FileUp, Plus, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ScaledSheet } from "@/components/resume/ScaledSheet";
import { MobileNav } from "@/components/MobileNav";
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

  // Next.js keeps this page alive (hidden) after you navigate away. Close every dialog and the
  // template chooser then, so coming back never shows a stale dialog or leftover backdrop.
  useLayoutEffect(
    () => () => {
      setPicked(null);
      setChoosing(false);
      setImporting(false);
    },
    [],
  );

  const openImport = () => {
    setChoosing(false);
    setPicked(null);
    setImporting(true);
  };
  const openChooser = () => {
    setImporting(false);
    setChoosing(true);
  };

  // Links from the app's bottom bar / home-screen shortcuts: ?new=1 opens the template chooser, ?convert=1 the CV import
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const wantsNew = q.has("new");
    const wantsConvert = q.has("convert");
    if (!wantsNew && !wantsConvert) return;
    window.history.replaceState(null, "", "/resumes");
    // Deferred so the state update happens outside the effect body
    queueMicrotask(() => (wantsNew ? openChooser() : openImport()));
  }, []);
  useEffect(() => {
    const onAction = (e: Event) => {
      if ((e as CustomEvent<string>).detail === "new") {
        openChooser();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else openImport();
    };
    window.addEventListener("crimson:action", onAction);
    return () => window.removeEventListener("crimson:action", onAction);
  }, []);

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
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-6 sm:px-6 sm:pt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-hero text-3xl font-bold tracking-[-0.03em] sm:text-4xl">My resumes</h1>
            <p className="mt-2 text-sm text-ink-soft">Saved in this browser only. Clearing your browser data will remove them.</p>
          </div>
          {/* Phones: New resume full width on top, the other two side by side */}
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
            <Button
              variant="ghost"
              onClick={() => fileRef.current?.click()}
              title="Restore a .json backup made with this site"
              className="order-3 h-11 pointer-fine:h-10 whitespace-nowrap border border-line bg-white px-3 sm:border-transparent sm:bg-transparent sm:order-none sm:px-4"
            >
              <Upload size={16} /> Restore backup
            </Button>
            <Button onClick={openImport} className="order-2 h-11 whitespace-nowrap px-3 sm:order-none sm:px-4 pointer-fine:h-10">
              <FileUp size={16} /> Convert my CV
            </Button>
            <Button variant="primary" onClick={openChooser} className="order-1 col-span-2 h-12 whitespace-nowrap sm:order-none sm:col-span-1 sm:h-11 pointer-fine:sm:h-10">
              <Plus size={16} /> New resume
            </Button>
          </div>
        </div>

        {/* Template chooser */}
        {/* Shown at full size with a quick CSS fade (no height animation, so no card is ever clipped) */}
          {choosing && (
            <div className="cr-in">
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
            </div>
          )}

        {!hydrated ? (
          <div className="mt-16 text-center text-sm text-ink-soft">Loading…</div>
        ) : resumes.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-dashed border-line bg-white/50 px-6 py-16 text-center">
            <h2 className="font-display text-2xl font-semibold">No resumes yet</h2>
            <p className="mt-2 text-sm text-ink-soft">Create your first one. It takes about ten minutes.</p>
            <Button variant="primary" className="mt-6" onClick={openChooser}>
              <Plus size={16} /> New resume
            </Button>
          </div>
        ) : (
          // Saved resumes show at once: no entrance fade to wait on
          <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-5 sm:mt-10 sm:gap-6 lg:grid-cols-4">
              {[...resumes]
                .sort((a, b) => b.updatedAt - a.updatedAt)
                .map((r) => (
                  <div key={r.id} className="group">
                    <button onClick={() => open(r.id)} className="block w-full rounded-2xl bg-paper-deep p-2.5 transition hover:bg-crimson-soft active:scale-[0.98] sm:rounded-lg sm:p-4">
                      <div className="paper-shadow overflow-hidden rounded-sm transition group-hover:-translate-y-1">
                        <ScaledSheet resume={r} clip />
                      </div>
                    </button>
                    <div className="mt-2 flex flex-col gap-1 sm:mt-3 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
                      <button onClick={() => open(r.id)} className="min-h-11 min-w-0 text-left">
                        <span className="block truncate text-sm font-medium sm:text-base">{r.name || r.personal.fullName || "Untitled resume"}</span>
                        <span className="block truncate text-xs text-ink-soft">
                          {TEMPLATES[r.templateId].name} · {new Date(r.updatedAt).toLocaleDateString()}
                        </span>
                      </button>
                      <div className="-ml-2 flex shrink-0 sm:ml-0">
                        <IconButton label="Duplicate" onClick={() => duplicate(r.id)}>
                          <Copy size={15} />
                        </IconButton>
                        <IconButton
                          label="Delete"
                          className="hover:!bg-red-50 hover:!text-red-700"
                          onClick={() => confirm(`Delete "${r.name || r.personal.fullName}"? This can't be undone.`) && remove(r.id)}
                        >
                          <Trash2 size={15} />
                        </IconButton>
                      </div>
                    </div>
                  </div>
                ))}
          </div>
        )}
      </main>
      <SiteFooter />
      <MobileNav />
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
