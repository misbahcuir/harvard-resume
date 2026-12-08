"use client";

import { AnimatePresence, motion, Reorder } from "framer-motion";
import { ArrowLeft, Check, ChevronDown, FileDown, FileText, Info, Loader2, Palette, Plus, Redo2, Save, Undo2, X } from "lucide-react";
import clsx from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SectionEditor } from "@/components/editor/SectionEditor";
import { ScaledSheet } from "@/components/resume/ScaledSheet";
import { Button, Field, Input } from "@/components/ui/primitives";
import { downloadDocx, downloadJson, downloadPdf } from "@/lib/export/download";
import { SECTION_PRESETS, newSection } from "@/lib/sample";
import { useHydrated, useResumeStore } from "@/lib/store";
import { TEMPLATES, TEMPLATE_LIST } from "@/lib/templates";
import type { Density, PersonalInfo, Resume, Section } from "@/lib/types";

export default function EditorPage() {
  const hydrated = useHydrated();
  const router = useRouter();
  const resume = useResumeStore((s) => s.resumes.find((r) => r.id === s.activeId) ?? null);

  useEffect(() => {
    if (hydrated && !resume) router.replace("/resumes");
  }, [hydrated, resume, router]);

  if (!hydrated || !resume) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-ink-soft">
        <Loader2 className="mr-2 animate-spin" size={16} /> Loading your resume…
      </div>
    );
  }
  return <Editor resume={resume} />;
}

function Editor({ resume }: { resume: Resume }) {
  const update = useResumeStore((s) => s.update);
  const set = (fn: (d: Resume) => void) => update(resume.id, fn);
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const [newestSection, setNewestSection] = useState<string | null>(null);
  const { pages, counting } = usePdfPageCount(resume);
  const undo = useResumeStore((s) => s.undo);
  const redo = useResumeStore((s) => s.redo);

  // ⌘Z / Ctrl+Z undo, ⌘⇧Z / Ctrl+Y redo, across the whole editor
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const k = e.key.toLowerCase();
      if (k === "z") {
        e.preventDefault();
        if (e.shiftKey) redo(resume.id);
        else undo(resume.id);
      } else if (k === "y") {
        e.preventDefault();
        redo(resume.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [resume.id, undo, redo]);

  const setPersonal = (k: keyof PersonalInfo, v: string) => set((d) => void (d.personal[k] = v));
  const updateSection = (id: string) => (fn: (s: Section) => void) =>
    set((d) => {
      const s = d.sections.find((x) => x.id === id);
      if (s) fn(s);
    });

  return (
    <div className="flex h-dvh flex-col">
      <TopBar resume={resume} set={set} />

      {/* Mobile switcher */}
      <div className="flex border-b border-line bg-white lg:hidden">
        {(["edit", "preview"] as const).map((v) => (
          <button
            key={v}
            onClick={() => setMobileView(v)}
            className={clsx("relative flex-1 py-2.5 text-sm font-medium capitalize", mobileView === v ? "text-crimson" : "text-ink-soft")}
          >
            {v}
            {mobileView === v && <motion.span layoutId="mobile-tab" className="absolute inset-x-6 bottom-0 h-0.5 bg-crimson" />}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Form */}
        <div className={clsx("min-h-0 w-full overflow-y-auto border-line lg:w-[46%] lg:max-w-[640px] lg:border-r", mobileView === "preview" && "hidden lg:block")}>
          <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-6">
            {resume.importedFrom && (
              <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                <Info size={18} className="mt-0.5 shrink-0 text-amber-700" />
                <p className="flex-1">
                  Imported from <b>{resume.importedFrom}</b>. Please check each section: open it to fix anything that landed in the wrong field
                  (for example, a job title and an organization swapped).
                </p>
                <button aria-label="Dismiss" className="self-start rounded p-0.5 hover:bg-amber-100" onClick={() => set((d) => void delete d.importedFrom)}>
                  <X size={16} />
                </button>
              </div>
            )}
            <section className="rounded-xl border border-line bg-white p-4 sm:p-5">
              <h2 className="mb-4 font-display text-xl font-semibold">Personal details</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Full name" className="sm:col-span-2">
                  <Input value={resume.personal.fullName} placeholder="FirstName LastName" onChange={(e) => setPersonal("fullName", e.target.value)} />
                </Field>
                <Field label="Email">
                  <Input type="email" value={resume.personal.email} placeholder="you@college.harvard.edu" onChange={(e) => setPersonal("email", e.target.value)} />
                </Field>
                <Field label="Phone">
                  <Input value={resume.personal.phone} placeholder="(617) 555-0100" onChange={(e) => setPersonal("phone", e.target.value)} />
                </Field>
                <Field label="Address / City">
                  <Input value={resume.personal.location} placeholder="Cambridge, MA 02138" onChange={(e) => setPersonal("location", e.target.value)} />
                </Field>
                <Field label="LinkedIn">
                  <Input value={resume.personal.linkedin} placeholder="linkedin.com/in/you" onChange={(e) => setPersonal("linkedin", e.target.value)} />
                </Field>
                <Field label="Website (optional)">
                  <Input value={resume.personal.website} placeholder="yourname.com" onChange={(e) => setPersonal("website", e.target.value)} />
                </Field>
                <Field label="Pronouns (optional)">
                  <Input value={resume.personal.pronouns} placeholder="she/her" onChange={(e) => setPersonal("pronouns", e.target.value)} />
                </Field>
                <Field label="Line under name (optional)" className="sm:col-span-2" hint="Common on academic CVs, e.g. your department and university.">
                  <Input
                    value={resume.personal.headline}
                    placeholder="Department of History, Harvard University"
                    onChange={(e) => setPersonal("headline", e.target.value)}
                  />
                </Field>
              </div>
            </section>

            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold">Sections</h2>
                <span className="text-xs text-ink-soft">Drag ⋮⋮ to reorder</span>
              </div>
              <Reorder.Group
                axis="y"
                values={resume.sections.map((s) => s.id)}
                onReorder={(ids: string[]) =>
                  set((d) => {
                    d.sections = ids.map((id) => d.sections.find((s) => s.id === id)!).filter(Boolean);
                  })
                }
                className="space-y-3"
              >
                {resume.sections.map((s) => (
                  <SectionEditor
                    key={s.id}
                    section={s}
                    defaultOpen={s.id === newestSection}
                    onChange={updateSection(s.id)}
                    onDelete={() => {
                      if (confirm(`Delete the "${s.title}" section?`)) set((d) => void (d.sections = d.sections.filter((x) => x.id !== s.id)));
                    }}
                  />
                ))}
              </Reorder.Group>
              <AddSection
                onAdd={(type, title) => {
                  const sec = newSection(type, title);
                  setNewestSection(sec.id);
                  set((d) => void d.sections.push(sec));
                }}
              />
            </div>

            <p className="pb-6 text-center text-xs text-ink-soft">
              Tip: select text in a details or bullet box and use <b>B</b> or <i>I</i> to format it. ⌘Z / Ctrl+Z undoes any change.
            </p>
          </div>
        </div>

        {/* Preview */}
        <div className={clsx("min-h-0 flex-1 overflow-y-auto bg-paper-deep/70", mobileView === "edit" && "hidden lg:block")}>
          <div className="mx-auto max-w-[820px] p-4 sm:p-8">
            <PreviewBar resume={resume} pages={pages} counting={counting} set={set} />
            <motion.div layout className="paper-shadow overflow-hidden rounded-sm bg-white">
              <ScaledSheet resume={resume} showPageBreaks />
            </motion.div>
            <p className="mt-3 text-center text-xs text-ink-soft">
              {pages !== null && pages > 1 && (resume.density ?? "standard") !== "compact"
                ? `Runs onto ${pages} pages. Try Compact spacing, or trim a few lines, if you need one page.`
                : "Red lines mark page breaks. Harvard advisors recommend one page for most undergraduates."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function TopBar({ resume, set }: { resume: Resume; set: (fn: (d: Resume) => void) => void }) {
  const [busy, setBusy] = useState<"pdf" | "docx" | null>(null);
  const [savedFlash, setSavedFlash] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSavedFlash(true);
    const t = setTimeout(() => setSavedFlash(false), 1200);
    return () => clearTimeout(t);
  }, [resume.updatedAt]);

  const run = async (kind: "pdf" | "docx") => {
    setBusy(kind);
    try {
      await (kind === "pdf" ? downloadPdf(resume) : downloadDocx(resume));
    } catch (e) {
      console.error(e);
      alert("Sorry, the download failed. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <header className="z-20 flex flex-wrap items-center gap-2 border-b border-line bg-white px-3 py-2 sm:px-4">
      <Link href="/resumes" className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-soft hover:bg-ink/5 hover:text-ink" aria-label="Back to my resumes">
        <ArrowLeft size={18} />
      </Link>
      <input
        value={resume.name}
        onChange={(e) => set((d) => void (d.name = e.target.value))}
        aria-label="Resume name"
        className="h-9 min-w-0 flex-1 rounded-md bg-transparent px-2 font-display text-lg font-semibold hover:bg-paper focus:bg-paper focus:outline-none sm:max-w-xs"
      />
      <span className="hidden items-center gap-1 text-xs text-ink-soft md:flex">
        <AnimatePresence mode="wait" initial={false}>
          {savedFlash ? (
            <motion.span key="s" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-1 text-emerald-700">
              <Check size={13} /> Saved
            </motion.span>
          ) : (
            <motion.span key="l" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-1">
              <Save size={13} /> Saved in this browser
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <UndoRedo id={resume.id} />
        <TemplatePicker resume={resume} set={set} />
        <select
          aria-label="Page size"
          value={resume.pageSize}
          onChange={(e) => set((d) => void (d.pageSize = e.target.value as Resume["pageSize"]))}
          className="h-10 rounded-lg border border-line bg-white px-2 text-sm"
        >
          <option value="LETTER">US Letter</option>
          <option value="A4">A4</option>
        </select>
        <Button onClick={() => run("docx")} disabled={!!busy}>
          {busy === "docx" ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />} Word
        </Button>
        <Button variant="primary" onClick={() => run("pdf")} disabled={!!busy}>
          {busy === "pdf" ? <Loader2 size={16} className="animate-spin" /> : <FileDown size={16} />} PDF
        </Button>
        <button onClick={() => downloadJson(resume)} className="hidden text-xs text-ink-soft underline-offset-2 hover:text-ink hover:underline xl:block" title="Save a backup file you can import later">
          Backup
        </button>
      </div>
    </header>
  );
}

function TemplatePicker({ resume, set }: { resume: Resume; set: (fn: (d: Resume) => void) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <Button onClick={() => setOpen(!open)} aria-expanded={open}>
        <Palette size={16} /> {TEMPLATES[resume.templateId].name}
        <ChevronDown size={14} className={clsx("transition", open && "rotate-180")} />
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-x-3 top-28 z-40 rounded-2xl border border-line bg-white p-4 shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[560px]"
          >
            <p className="mb-3 text-xs font-medium uppercase tracking-widest text-ink-soft">Switch template</p>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {TEMPLATE_LIST.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    set((d) => void (d.templateId = t.id));
                    setOpen(false);
                  }}
                  className="group text-left"
                >
                  <div
                    className={clsx(
                      "overflow-hidden rounded-md border-2 transition",
                      resume.templateId === t.id ? "border-crimson" : "border-transparent group-hover:border-line",
                    )}
                  >
                    <ScaledSheet resume={{ ...resume, templateId: t.id }} clip />
                  </div>
                  <span className={clsx("mt-1.5 block text-xs font-medium", resume.templateId === t.id && "text-crimson")}>{t.name}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AddSection({ onAdd }: { onAdd: (type: Section["type"], title: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-3">
      <Button variant="secondary" className="w-full border-dashed" onClick={() => setOpen(!open)}>
        <Plus size={16} /> Add section
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {SECTION_PRESETS.map((p) => (
                <button
                  key={p.key}
                  onClick={() => {
                    onAdd(p.type, p.title);
                    setOpen(false);
                  }}
                  className="rounded-lg border border-line bg-white p-3 text-left transition hover:border-crimson hover:bg-crimson-soft/40"
                >
                  <span className="block text-sm font-medium">{p.title}</span>
                  <span className="text-xs text-ink-soft">{p.hint}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Undo / redo buttons; disabled when there is nothing to undo or redo. */
function UndoRedo({ id }: { id: string }) {
  const canUndo = useResumeStore((s) => (s.past[id]?.length ?? 0) > 0);
  const canRedo = useResumeStore((s) => (s.future[id]?.length ?? 0) > 0);
  const undo = useResumeStore((s) => s.undo);
  const redo = useResumeStore((s) => s.redo);
  const btn =
    "flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-white text-ink transition hover:border-ink/25 disabled:cursor-not-allowed disabled:opacity-35";
  return (
    <div className="flex gap-1">
      <button type="button" className={btn} onClick={() => undo(id)} disabled={!canUndo} aria-label="Undo" title="Undo (⌘Z / Ctrl+Z)">
        <Undo2 size={16} />
      </button>
      <button type="button" className={btn} onClick={() => redo(id)} disabled={!canRedo} aria-label="Redo" title="Redo (⌘⇧Z / Ctrl+Y)">
        <Redo2 size={16} />
      </button>
    </div>
  );
}

const DENSITIES: { id: Density; label: string }[] = [
  { id: "compact", label: "Compact" },
  { id: "standard", label: "Standard" },
  { id: "roomy", label: "Roomy" },
];

/**
 * Exact page count: renders the real PDF in the background shortly after editing pauses,
 * so the number always matches the download.
 */
function usePdfPageCount(resume: Resume) {
  const [pages, setPages] = useState<number | null>(null);
  const [counting, setCounting] = useState(true);
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      setCounting(true);
      try {
        const { countPdfPages } = await import("@/lib/export/pdf");
        const n = await countPdfPages(resume);
        if (!cancelled) setPages(n);
      } catch {
        /* keep the last known count */
      } finally {
        if (!cancelled) setCounting(false);
      }
    }, 1200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [resume]);
  return { pages, counting };
}

/** Above the preview: page count of the PDF and the spacing switch. */
function PreviewBar({
  resume,
  pages,
  counting,
  set,
}: {
  resume: Resume;
  pages: number | null;
  counting: boolean;
  set: (fn: (d: Resume) => void) => void;
}) {
  const density = resume.density ?? "standard";
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <span
        className={clsx(
          "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition",
          pages === null ? "bg-paper text-ink-soft" : pages === 1 ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800",
        )}
        aria-live="polite"
        title="Page count of the PDF you will download"
      >
        {counting ? <Loader2 size={13} className="animate-spin" /> : <FileText size={13} />}
        {pages === null ? "Counting pages…" : `${pages} ${pages === 1 ? "page" : "pages"} in PDF`}
      </span>
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-ink-soft">Spacing</span>
        <div role="radiogroup" aria-label="Spacing" className="flex rounded-lg border border-line bg-white p-0.5">
          {DENSITIES.map((d) => (
            <button
              key={d.id}
              role="radio"
              aria-checked={density === d.id}
              onClick={() => set((r) => void (r.density = d.id))}
              className={clsx(
                "rounded-md px-2.5 py-1 text-xs font-semibold transition",
                density === d.id ? "bg-crimson text-white" : "text-ink-soft hover:bg-paper hover:text-ink",
              )}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
