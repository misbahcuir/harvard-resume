"use client";

import { AnimatePresence, motion, Reorder, useDragControls } from "framer-motion";
import { ArrowDown, ArrowUp, ChevronDown, Eye, EyeOff, GripVertical, Plus, Trash2 } from "lucide-react";
import clsx from "clsx";
import { useState, type ReactNode } from "react";
import type { EducationItem, ExperienceItem, ListItem, Section, SkillItem } from "@/lib/types";
import { newEducation, newExperience, newListItem, newSkill } from "@/lib/sample";
import { Button, Field, IconButton, Input } from "@/components/ui/primitives";
import { RichTextField, type Chip } from "@/components/ui/RichTextField";

type SectionUpdater = (fn: (s: Section) => void) => void;

/** Short guidance shown at the top of each section. */
const GUIDANCE: Record<Section["type"], string> = {
  education:
    "List your most recent school first. Add your thesis, relevant coursework, honors or GPA as details; dates and grades line up on the right.",
  experience:
    "Most recent position first. Start each bullet with an action verb, quantify results where you can, and skip personal pronouns.",
  list: "One entry per item, such as an award, publication or talk. Put the year in the date box so it lines up on the right.",
  skills: "Group skills under labels such as Technical, Language, Laboratory or Interests, and add your level where it helps.",
  text: "Two or three sentences about who you are and what you're looking for. Keep it specific.",
};

const EDUCATION_CHIPS: Chip[] = [
  { label: "Thesis", insert: "**Thesis:** " },
  { label: "Coursework", insert: "**Relevant Coursework:** " },
  { label: "Honors", insert: "**Honors:** " },
  { label: "GPA", insert: "**GPA:** " },
  { label: "Advisor", insert: "Advisor: " },
  { label: "Study abroad", insert: "Study abroad: " },
];

const EXPERIENCE_CHIPS: Chip[] = [
  { label: "Achievement", insert: "**Achievement:** " },
  { label: "Project", insert: "**Project:** " },
  { label: "Advisor", insert: "Advisor: " },
  { label: "Award", insert: "**Award:** " },
];

const ADD_LABEL: Record<Section["type"], string> = {
  education: "Add school",
  experience: "Add position",
  list: "Add item",
  skills: "Add skill line",
  text: "",
};

export function SectionEditor({
  section,
  onChange,
  onDelete,
  defaultOpen = false,
}: {
  section: Section;
  onChange: SectionUpdater;
  onDelete: () => void;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const controls = useDragControls();
  const count = section.type === "text" ? (section.content ? 1 : 0) : section.items.length;

  return (
    <Reorder.Item
      value={section.id}
      dragListener={false}
      dragControls={controls}
      className="rounded-xl border border-line bg-white shadow-[0_1px_2px_rgb(0_0_0/0.03)]"
      whileDrag={{ scale: 1.02, boxShadow: "0 12px 32px -8px rgb(0 0 0 / 0.25)" }}
    >
      <div className="flex items-center gap-1 px-2 py-2">
        <button
          type="button"
          aria-label="Drag to reorder"
          title="Drag to reorder"
          onPointerDown={(e) => controls.start(e)}
          className="flex h-10 w-8 cursor-grab touch-none sm:h-8 sm:w-6 items-center justify-center text-ink-soft/50 hover:text-ink active:cursor-grabbing"
        >
          <GripVertical size={16} />
        </button>
        <button type="button" onClick={() => setOpen(!open)} className="flex min-w-0 flex-1 items-center gap-2 py-1 text-left">
          <span className={clsx("truncate font-medium", !section.visible && "text-ink-soft line-through")}>{section.title || "Untitled section"}</span>
          <span className="shrink-0 rounded-full bg-paper px-2 py-0.5 text-[11px] text-ink-soft">{count}</span>
        </button>
        <IconButton label={section.visible ? "Hide from resume" : "Show on resume"} onClick={() => onChange((s) => void (s.visible = !s.visible))}>
          {section.visible ? <Eye size={15} /> : <EyeOff size={15} />}
        </IconButton>
        <IconButton label="Delete section" className="hover:!bg-red-50 hover:!text-red-700" onClick={onDelete}>
          <Trash2 size={15} />
        </IconButton>
        <IconButton label={open ? "Collapse" : "Expand"} onClick={() => setOpen(!open)}>
          <ChevronDown size={16} className={clsx("transition-transform", open && "rotate-180")} />
        </IconButton>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="space-y-4 border-t border-line px-3 pb-4 pt-4 sm:px-4">
              <p className="rounded-lg bg-paper px-3 py-2 text-xs leading-relaxed text-ink-soft">{GUIDANCE[section.type]}</p>
              <Field label="Section title">
                <Input value={section.title} onChange={(e) => onChange((s) => void (s.title = e.target.value))} />
              </Field>
              <SectionBody section={section} onChange={onChange} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Reorder.Item>
  );
}

function SectionBody({ section, onChange }: { section: Section; onChange: SectionUpdater }) {
  if (section.type === "text") {
    return (
      <RichTextField
        label="Text"
        value={section.content}
        minHeight={110}
        placeholder="e.g. Economics student with research experience in development finance…"
        onChange={(v) => onChange((s) => s.type === "text" && (s.content = v))}
      />
    );
  }

  const items = section.items as { id: string }[];
  const move = (i: number, dir: -1 | 1) =>
    onChange((s) => {
      if (s.type === "text") return;
      const arr = s.items as { id: string }[];
      const j = i + dir;
      if (j < 0 || j >= arr.length) return;
      [arr[i], arr[j]] = [arr[j], arr[i]];
    });
  const removeItem = (i: number) => onChange((s) => s.type !== "text" && void (s.items as unknown[]).splice(i, 1));
  const add = () =>
    onChange((s) => {
      if (s.type === "education") s.items.push(newEducation());
      if (s.type === "experience") s.items.push(newExperience());
      if (s.type === "list") s.items.push(newListItem());
      if (s.type === "skills") s.items.push(newSkill());
    });
  const patch = <T,>(i: number, key: keyof T, value: string) =>
    onChange((s) => {
      if (s.type === "text") return;
      (s.items[i] as T)[key] = value as T[keyof T];
    });

  const compact = section.type === "list" || section.type === "skills";

  return (
    <div className="space-y-3">
      <AnimatePresence initial={false}>
        {items.map((item, i) => (
          <motion.div
            key={item.id}
            layout
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            className={clsx("relative rounded-lg border border-line/80 bg-paper/50", compact ? "p-3" : "p-3 sm:p-4")}
          >
            <ItemToolbar index={i} total={items.length} onMove={move} onRemove={removeItem} />
            {section.type === "education" && <EducationFields item={item as EducationItem} set={(k, v) => patch<EducationItem>(i, k, v)} />}
            {section.type === "experience" && <ExperienceFields item={item as ExperienceItem} set={(k, v) => patch<ExperienceItem>(i, k, v)} />}
            {section.type === "list" && <ListFields item={item as ListItem} set={(k, v) => patch<ListItem>(i, k, v)} />}
            {section.type === "skills" && <SkillFields item={item as SkillItem} set={(k, v) => patch<SkillItem>(i, k, v)} />}
          </motion.div>
        ))}
      </AnimatePresence>
      <Button size="sm" variant="ghost" onClick={add} className="w-full border border-dashed border-line">
        <Plus size={15} /> {ADD_LABEL[section.type]}
      </Button>
    </div>
  );
}

function ItemToolbar({
  index,
  total,
  onMove,
  onRemove,
}: {
  index: number;
  total: number;
  onMove: (i: number, d: -1 | 1) => void;
  onRemove: (i: number) => void;
}) {
  return (
    <div className="-mr-1.5 -mt-1.5 mb-0.5 flex justify-end sm:absolute sm:right-2 sm:top-2 sm:m-0">
      <IconButton label="Move up" disabled={index === 0} onClick={() => onMove(index, -1)} className="sm:!h-7 sm:!w-7">
        <ArrowUp size={14} />
      </IconButton>
      <IconButton label="Move down" disabled={index === total - 1} onClick={() => onMove(index, 1)} className="sm:!h-7 sm:!w-7">
        <ArrowDown size={14} />
      </IconButton>
      <IconButton label="Remove" onClick={() => onRemove(index)} className="hover:!bg-red-50 hover:!text-red-700 sm:!h-7 sm:!w-7">
        <Trash2 size={14} />
      </IconButton>
    </div>
  );
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2">{children}</div>;
}

function EducationFields({ item, set }: { item: EducationItem; set: (k: keyof EducationItem, v: string) => void }) {
  return (
    <div className="space-y-3 sm:pt-6">
      <Grid>
        <Field label="Institution">
          <Input value={item.institution} placeholder="Harvard University" onChange={(e) => set("institution", e.target.value)} />
        </Field>
        <Field label="Location">
          <Input value={item.location} placeholder="Cambridge, MA" onChange={(e) => set("location", e.target.value)} />
        </Field>
        <Field label="Degree & concentration">
          <Input value={item.degree} placeholder="A.B., Government. GPA 3.8" onChange={(e) => set("degree", e.target.value)} />
        </Field>
        <Field label="Date (right side)">
          <Input value={item.date} placeholder="May 2027" onChange={(e) => set("date", e.target.value)} />
        </Field>
        <Field label="Grade / GPA (right side, optional)" className="sm:col-span-2">
          <Input value={item.grade ?? ""} placeholder="GPA 3.85 / 4.00, First Class Honours…" onChange={(e) => set("grade", e.target.value)} />
        </Field>
      </Grid>
      <div>
        <RichTextField
          label="Details"
          bullets="toggle"
          chips={EDUCATION_CHIPS}
          value={item.details}
          placeholder={"Thesis, relevant coursework, honors, advisor, study abroad…\nUse the buttons above to add a line."}
          onChange={(v) => set("details", v)}
        />
        <p className="mt-1 text-xs text-ink-soft/70">One detail per line. &quot;Right side&quot; puts a year or grade at the right edge.</p>
      </div>
    </div>
  );
}

function ExperienceFields({ item, set }: { item: ExperienceItem; set: (k: keyof ExperienceItem, v: string) => void }) {
  return (
    <div className="space-y-3 sm:pt-6">
      <Grid>
        <Field label="Organization">
          <Input value={item.organization} placeholder="Organization name" onChange={(e) => set("organization", e.target.value)} />
        </Field>
        <Field label="Location">
          <Input value={item.location} placeholder="City, State (or Remote)" onChange={(e) => set("location", e.target.value)} />
        </Field>
        <Field label="Position title">
          <Input value={item.title} placeholder="Research Assistant" onChange={(e) => set("title", e.target.value)} />
        </Field>
        <Field label="Dates (right side)">
          <Input value={item.date} placeholder="Jun 2025 – Aug 2025" onChange={(e) => set("date", e.target.value)} />
        </Field>
      </Grid>
      <div>
        <RichTextField
          label="Bullet points"
          bullets="all"
          chips={EXPERIENCE_CHIPS}
          value={item.bullets}
          minHeight={100}
          placeholder={"Analyzed 2,000+ survey responses to identify…\nLed a team of 5 to…"}
          onChange={(v) => set("bullets", v)}
        />
        <p className="mt-1 text-xs text-ink-soft/70">Press Enter for a new bullet. Start with an action verb and add numbers where you can.</p>
      </div>
    </div>
  );
}

function ListFields({ item, set }: { item: ListItem; set: (k: keyof ListItem, v: string) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_8rem] sm:pr-20">
      <RichTextField label="Entry" value={item.text} minHeight={56} placeholder="Award, publication or activity" onChange={(v) => set("text", v.replace(/\n+/g, " "))} />
      <Field label="Date (right side)">
        <Input value={item.date} placeholder="2025" onChange={(e) => set("date", e.target.value)} />
      </Field>
    </div>
  );
}

function SkillFields({ item, set }: { item: SkillItem; set: (k: keyof SkillItem, v: string) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[9rem_1fr] sm:pr-20">
      <Field label="Label">
        <Input value={item.label} placeholder="Technical" onChange={(e) => set("label", e.target.value)} />
      </Field>
      <Field label="Details">
        <Input value={item.value} placeholder="Python, R, Excel…" onChange={(e) => set("value", e.target.value)} />
      </Field>
    </div>
  );
}
