"use client";

import { AnimatePresence, motion, Reorder } from "framer-motion";
import { ArrowLeft, Check, ChevronDown, Eye, FileDown, FileText, Info, Loader2, Palette, PenLine, Plus, Redo2, Save, Undo2, X, ZoomIn, ZoomOut } from "lucide-react";
import clsx from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SectionEditor } from "@/components/editor/SectionEditor";
import { ScaledSheet } from "@/components/resume/ScaledSheet";
import { BottomSheet } from "@/components/ui/BottomSheet";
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
  const [sheet, setSheet] = useState<"design" | "download" | null>(null);
  // Phones: the page fits the screen by default; zoom doubles it so the text is readable
  const [zoomed, setZoomed] = useState(false);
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

      <div className="flex min-h-0 flex-1">
        {/* Form */}
        <div className={clsx("min-h-0 w-full overflow-y-auto overscroll-contain border-line lg:w-[46%] lg:max-w-[640px] lg:border-r", mobileView === "preview" && "hidden lg:block")}>
          <div className="mx-auto max-w-2xl space-y-6 px-3 py-4 sm:p-6">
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
              Tip: select text in a details or bullet box and use <b>B</b> or <i>I</i> to format it.{" "}
              <span className="lg:hidden">The arrows at the top undo and redo any change.</span>
              <span className="hidden lg:inline">⌘Z / Ctrl+Z undoes any change.</span>
            </p>
          </div>
        </div>

        {/* Preview */}
        <div className={clsx("min-h-0 flex-1 overflow-y-auto overscroll-contain bg-paper-deep/70", mobileView === "edit" && "hidden lg:block")}>
          <div className="mx-auto max-w-[820px] p-4 sm:p-8">
            <PreviewBar resume={resume} pages={pages} counting={counting} set={set} />
            <button
              onClick={() => setZoomed(!zoomed)}
              className="mb-3 inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-xs font-semibold text-ink active:scale-95 lg:hidden"
            >
              {zoomed ? <ZoomOut size={15} /> : <ZoomIn size={15} />} {zoomed ? "Fit to screen" : "Zoom in to read"}
            </button>
            <div className={clsx(zoomed && "-mx-4 overflow-x-auto overscroll-x-contain px-4 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:overflow-visible lg:px-0")}>
              <motion.div layout className={clsx("paper-shadow overflow-hidden rounded-sm bg-white", zoomed && "w-[220%] sm:w-[160%] lg:w-auto")}>
                <ScaledSheet resume={resume} showPageBreaks />
              </motion.div>
            </div>
            <p className="mt-3 text-center text-xs text-ink-soft">
              {pages !== null && pages > 1 && (resume.density ?? "standard") !== "compact"
                ? `Runs onto ${pages} pages. Try Compact spacing, or trim a few lines, if you need one page.`
                : "Red lines mark page breaks. Harvard advisors recommend one page for most undergraduates."}
            </p>
          </div>
        </div>
      </div>

      <MobileBar view={mobileView} onView={setMobileView} onSheet={setSheet} pages={pages} />
      <DesignSheet open={sheet === "design"} onClose={() => setSheet(null)} resume={resume} set={set} />
      <DownloadSheet open={sheet === "download"} onClose={() => setSheet(null)} resume={resume} pages={pages} counting={counting} />
    </div>
  );
}

/** Phones and tablets: app-style tab bar at the bottom of the editor. */
function MobileBar({
  view,
  onView,
  onSheet,
  pages,
}: {
  view: "edit" | "preview";
  onView: (v: "edit" | "preview") => void;
  onSheet: (s: "design" | "download") => void;
  pages: number | null;
}) {
  const tab = "relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition active:scale-95";
  return (
    <nav aria-label="Editor" className="border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="mx-auto flex h-16 max-w-xl items-stretch px-1">
        {(
          [
            { id: "edit", label: "Edit", icon: PenLine },
            { id: "preview", label: "Preview", icon: Eye },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => onView(t.id)}
            aria-pressed={view === t.id}
            className={clsx(tab, view === t.id ? "text-crimson" : "text-ink-soft")}
          >
            {view === t.id && <motion.span layoutId="editor-tab" className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-crimson" />}
            <t.icon size={21} strokeWidth={view === t.id ? 2.4 : 2} />
            {t.label}
            {t.id === "preview" && pages !== null && (
              <span className="absolute right-[calc(50%-1.6rem)] top-1.5 rounded-full bg-paper px-1.5 text-[10px] font-semibold leading-4 text-ink-soft">
                {pages}p
              </span>
            )}
          </button>
        ))}
        <button onClick={() => onSheet("design")} className={clsx(tab, "text-ink-soft")}>
          <Palette size={21} />
          Design
        </button>
        <div className="flex flex-1 items-center justify-center px-1">
          <button
            onClick={() => onSheet("download")}
            className="flex h-11 w-full max-w-[8.5rem] items-center justify-center gap-1.5 rounded-2xl bg-crimson text-sm font-semibold text-white shadow-[0_8px_18px_-8px_rgb(165_28_48/0.8)] transition active:scale-95"
          >
            <FileDown size={17} /> Download
          </button>
        </div>
      </div>
    </nav>
  );
}

const segBtn = (on: boolean) =>
  clsx("flex-1 rounded-xl py-2.5 text-sm font-semibold transition", on ? "bg-white text-ink shadow-sm" : "text-ink-soft active:bg-white/60");

/** Template, page size and spacing, as one bottom sheet on phones. */
function DesignSheet({
  open,
  onClose,
  resume,
  set,
}: {
  open: boolean;
  onClose: () => void;
  resume: Resume;
  set: (fn: (d: Resume) => void) => void;
}) {
  const density = resume.density ?? "standard";
  return (
    <BottomSheet open={open} onClose={onClose} eyebrow="Design" title="Template & layout" wide>
      <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-ink-soft">Template</p>
      <div className="grid grid-cols-3 gap-3">
        {TEMPLATE_LIST.map((t) => (
          <button key={t.id} onClick={() => set((d) => void (d.templateId = t.id))} className="text-left active:scale-[0.98]">
            <div className={clsx("overflow-hidden rounded-lg border-2 bg-white transition", resume.templateId === t.id ? "border-crimson" : "border-line")}>
              <ScaledSheet resume={{ ...resume, templateId: t.id }} clip />
            </div>
            <span className={clsx("mt-1 flex items-center gap-1 text-xs font-medium", resume.templateId === t.id ? "text-crimson" : "text-ink")}>
              {resume.templateId === t.id && <Check size={12} />}
              {t.name}
            </span>
          </button>
        ))}
      </div>

      <p className="mb-2 mt-6 text-xs font-semibold uppercase tracking-widest text-ink-soft">Page size</p>
      <div role="radiogroup" aria-label="Page size" className="flex gap-1 rounded-2xl bg-paper p-1">
        {(
          [
            { id: "LETTER", label: "US Letter" },
            { id: "A4", label: "A4" },
          ] as const
        ).map((p) => (
          <button key={p.id} role="radio" aria-checked={resume.pageSize === p.id} onClick={() => set((d) => void (d.pageSize = p.id))} className={segBtn(resume.pageSize === p.id)}>
            {p.label}
          </button>
        ))}
      </div>

      <p className="mb-2 mt-6 text-xs font-semibold uppercase tracking-widest text-ink-soft">Spacing</p>
      <div role="radiogroup" aria-label="Spacing" className="flex gap-1 rounded-2xl bg-paper p-1">
        {DENSITIES.map((d) => (
          <button key={d.id} role="radio" aria-checked={density === d.id} onClick={() => set((r) => void (r.density = d.id))} className={segBtn(density === d.id)}>
            {d.label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-ink-soft">Compact fits more on a page; Roomy fills out a short resume.</p>

      <button onClick={onClose} className="mt-6 h-12 w-full rounded-2xl bg-ink font-semibold text-white active:scale-[0.99]">
        Done
      </button>
    </BottomSheet>
  );
}

/** PDF, Word and backup downloads, as one bottom sheet on phones. */
function DownloadSheet({
  open,
  onClose,
  resume,
  pages,
  counting,
}: {
  open: boolean;
  onClose: () => void;
  resume: Resume;
  pages: number | null;
  counting: boolean;
}) {
  const { busy, run } = useDownloads(resume);
  const option = "flex w-full items-center gap-4 rounded-2xl border border-line bg-white p-4 text-left transition active:scale-[0.99] disabled:opacity-60";
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      eyebrow="Download"
      title={resume.personal.fullName || resume.name}
      description={
        <span className="inline-flex items-center gap-1.5">
          {counting ? <Loader2 size={13} className="animate-spin" /> : <FileText size={13} />}
          {pages === null ? "Counting pages…" : `${pages} ${pages === 1 ? "page" : "pages"} · ${TEMPLATES[resume.templateId].name} · ${resume.pageSize === "A4" ? "A4" : "US Letter"}`}
        </span>
      }
    >
      <div className="space-y-3">
        <button onClick={() => run("pdf")} disabled={!!busy} className={clsx(option, "border-crimson/30 bg-crimson-soft/40")}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-crimson text-white">
            {busy === "pdf" ? <Loader2 size={20} className="animate-spin" /> : <FileDown size={20} />}
          </span>
          <span>
            <span className="block font-semibold">PDF</span>
            <span className="text-sm text-ink-soft">Best for applying. Looks the same everywhere.</span>
          </span>
        </button>
        <button onClick={() => run("docx")} disabled={!!busy} className={option}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2b579a] text-white">
            {busy === "docx" ? <Loader2 size={20} className="animate-spin" /> : <FileText size={20} />}
          </span>
          <span>
            <span className="block font-semibold">Word (.docx)</span>
            <span className="text-sm text-ink-soft">Edit it later in Word or Google Docs.</span>
          </span>
        </button>
        <button onClick={() => downloadJson(resume)} className={option}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-paper text-ink">
            <Save size={20} />
          </span>
          <span>
            <span className="block font-semibold">Backup file</span>
            <span className="text-sm text-ink-soft">Restore this resume on another phone or browser.</span>
          </span>
        </button>
      </div>
    </BottomSheet>
  );
}

/** PDF / Word download with a busy state, shared by the desktop toolbar and the phone Download sheet. */
function useDownloads(resume: Resume) {
  const [busy, setBusy] = useState<"pdf" | "docx" | null>(null);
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
  return { busy, run };
}

function TopBar({ resume, set }: { resume: Resume; set: (fn: (d: Resume) => void) => void }) {
  const { busy, run } = useDownloads(resume);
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

  return (
    <header className="z-20 flex items-center gap-2 border-b border-line bg-white px-2 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-4">
      <Link href="/resumes" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-ink/5 hover:text-ink active:bg-ink/10" aria-label="Back to my resumes">
        <ArrowLeft size={18} />
      </Link>
      <input
        value={resume.name}
        onChange={(e) => set((d) => void (d.name = e.target.value))}
        aria-label="Resume name"
        className="h-10 min-w-0 flex-1 truncate rounded-lg bg-transparent px-2 font-display text-lg font-semibold hover:bg-paper focus:bg-paper focus:outline-none lg:max-w-xs"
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
      {/* Phones and tablets: undo/redo on the title row; template, size and downloads live in the bottom bar */}
      <div className="ml-auto lg:hidden">
        <UndoRedo id={resume.id} />
      </div>
      <div className="ml-auto hidden flex-wrap items-center gap-2 lg:flex">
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
            className="absolute right-0 top-12 z-40 w-[560px] rounded-2xl border border-line bg-white p-4 shadow-2xl"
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
