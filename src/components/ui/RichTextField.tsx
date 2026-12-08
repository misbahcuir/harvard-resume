"use client";

import { Bold, CornerDownRight, Italic, List, Plus } from "lucide-react";
import clsx from "clsx";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { parseRich } from "@/lib/resume-utils";

/**
 * A small WYSIWYG field for resume text. It edits the app's plain format:
 *   **bold**, *italic*, one line per row, "- " for a bullet line, " | " for right-aligned text.
 *
 * bullets: "all"    → every line is a bullet (experience bullet points)
 *          "toggle" → the Bullet button turns lines into bullets (education details)
 *          "none"   → plain text (summaries, list entries)
 */
export interface Chip {
  label: string;
  /** Text inserted as a new line, e.g. "**Thesis:** " */
  insert: string;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function lineToHtml(line: string, bulletMode: "all" | "toggle" | "none"): string {
  let text = line;
  let bullet = false;
  if (bulletMode === "toggle") {
    const m = text.match(/^\s*[-•]\s+/);
    if (m) {
      bullet = true;
      text = text.slice(m[0].length);
    }
  } else if (bulletMode === "all") {
    text = text.replace(/^\s*[-•●▪–]\s+/, "");
  }
  const runs = parseRich(text);
  // A trailing space (e.g. after a "**Thesis:** " label) would collapse in HTML; keep it as &nbsp;
  // so the caret lands in normal text after the label instead of inside the bold part.
  const inner = runs
    .map((r, i) => {
      const t = i === runs.length - 1 && !r.bold && !r.italic ? r.text.replace(/ $/, "\u00a0") : r.text;
      return r.bold ? `<b>${esc(t)}</b>` : r.italic ? `<i>${esc(t)}</i>` : esc(t);
    })
    .join("");
  return `<div${bullet ? ' data-bullet="1"' : ""}>${inner || "<br>"}</div>`;
}

function toHtml(value: string, bulletMode: "all" | "toggle" | "none"): string {
  return (value || "").split("\n").map((l) => lineToHtml(l, bulletMode)).join("");
}

type Seg = { text: string; bold: boolean; italic: boolean };

/** Read the editor DOM back into the plain format. */
function fromDom(root: HTMLElement, bulletMode: "all" | "toggle" | "none"): string {
  const lines: { segs: Seg[]; bullet: boolean }[] = [];
  let cur: { segs: Seg[]; bullet: boolean } | null = null;
  const newLine = (bullet = false) => {
    cur = { segs: [], bullet };
    lines.push(cur);
  };

  const walk = (node: Node, bold: boolean, italic: boolean, inBlock: boolean) => {
    if (node.nodeType === Node.TEXT_NODE) {
      if (!cur) newLine();
      cur!.segs.push({ text: (node.textContent ?? "").replace(/ /g, " "), bold, italic });
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    const tag = node.tagName;
    if (tag === "BR") {
      // A trailing <br> just keeps an empty line open; otherwise it is a line break.
      if (node.nextSibling) newLine(cur?.bullet ?? false);
      return;
    }
    const isBlock = tag === "DIV" || tag === "P" || tag === "LI";
    const st = node.style;
    const b = bold || tag === "B" || tag === "STRONG" || Number(st.fontWeight) >= 600 || st.fontWeight === "bold";
    const it = italic || tag === "I" || tag === "EM" || st.fontStyle === "italic";
    if (isBlock && !node.querySelector("div,p,li")) {
      newLine(node.dataset.bullet === "1" || tag === "LI");
      node.childNodes.forEach((c) => walk(c, b, it, true));
      cur = null;
      return;
    }
    node.childNodes.forEach((c) => walk(c, b, it, inBlock || isBlock));
    if (isBlock) cur = null;
  };
  root.childNodes.forEach((c) => walk(c, false, false, false));

  return lines
    .map((l) => {
      // merge neighbouring runs with the same style, then wrap in ** / *
      const merged: Seg[] = [];
      for (const s of l.segs) {
        const last = merged[merged.length - 1];
        if (last && last.bold === s.bold && last.italic === s.italic) last.text += s.text;
        else merged.push({ ...s });
      }
      const text = merged
        .map((s) => {
          if (!s.text.trim()) return s.text;
          const lead = s.text.match(/^\s*/)![0];
          const trail = s.text.match(/\s*$/)![0];
          const core = s.text.trim().replace(/\*/g, "");
          if (s.bold) return `${lead}**${core}**${trail}`;
          if (s.italic) return `${lead}*${core}*${trail}`;
          return s.text;
        })
        .join("");
      return (bulletMode === "toggle" && l.bullet && text.trim() ? "- " : "") + text.replace(/\s+$/, "");
    })
    .join("\n")
    .replace(/\n+$/, "");
}

export function RichTextField({
  value,
  onChange,
  placeholder,
  bullets = "none",
  chips = [],
  minHeight = 88,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  bullets?: "all" | "toggle" | "none";
  chips?: Chip[];
  minHeight?: number;
  label?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef<string | null>(null);
  const [focused, setFocused] = useState(false);

  // Render external value changes (initial load, undo, chips); skip our own edits.
  useEffect(() => {
    const el = ref.current;
    if (!el || value === last.current) return;
    el.innerHTML = toHtml(value, bullets);
    last.current = value;
  }, [value, bullets]);

  const emit = () => {
    const el = ref.current;
    if (!el) return;
    const v = fromDom(el, bullets);
    last.current = v;
    onChange(v);
  };

  const exec = (cmd: "bold" | "italic") => {
    ref.current?.focus();
    document.execCommand(cmd);
    emit();
  };

  /** Toggle bullets on the line(s) touched by the selection. */
  const toggleBullet = () => {
    const el = ref.current;
    const sel = window.getSelection();
    if (!el || !sel || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    const blocks = [...el.children].filter((c) => range.intersectsNode(c)) as HTMLElement[];
    if (!blocks.length && el.firstElementChild) blocks.push(el.firstElementChild as HTMLElement);
    const on = blocks.some((b) => b.dataset.bullet !== "1");
    blocks.forEach((b) => (on ? (b.dataset.bullet = "1") : delete b.dataset.bullet));
    emit();
  };

  /** Put " | " at the caret: whatever follows is printed on the right (date, grade, year). */
  const insertRight = () => {
    ref.current?.focus();
    document.execCommand("insertText", false, " | ");
    emit();
  };

  /** Insert a labelled line (e.g. "Thesis:") at the end and put the caret after the label, in plain text. */
  const addChip = (c: Chip) => {
    const el = ref.current;
    if (!el) return;
    // drop a trailing empty line so the new detail doesn't leave a gap
    const lastEl = el.lastElementChild as HTMLElement | null;
    if (lastEl && !lastEl.textContent?.trim()) lastEl.remove();
    el.insertAdjacentHTML("beforeend", lineToHtml(c.insert, bullets));
    const line = el.lastElementChild!;
    let node = line.lastChild;
    if (!node || node.nodeType !== Node.TEXT_NODE) {
      node = document.createTextNode("\u00a0");
      line.appendChild(node);
    }
    el.focus();
    const r = document.createRange();
    r.setStart(node, node.textContent?.length ?? 0);
    r.collapse(true);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(r);
    emit();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const mod = e.metaKey || e.ctrlKey;
    if (mod && (e.key === "b" || e.key === "i")) {
      e.preventDefault();
      exec(e.key === "b" ? "bold" : "italic");
    }
  };

  const btn =
    "inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-md px-2 text-xs font-medium text-ink-soft transition hover:bg-ink/5 hover:text-ink active:bg-ink/10 pointer-fine:h-7 pointer-fine:min-w-7 pointer-fine:px-1.5";

  return (
    <div>
      {label && <span className="mb-1.5 block text-xs font-medium tracking-wide text-ink-soft">{label}</span>}
      <div
        className={clsx(
          "rounded-lg border bg-white transition",
          focused ? "border-crimson ring-2 ring-crimson/15" : "border-line",
        )}
      >
        <div className="no-scrollbar flex items-center gap-0.5 overflow-x-auto border-b border-line/70 px-1.5 py-1 sm:flex-wrap sm:overflow-visible">
          <button type="button" className={btn} title="Bold (⌘B)" aria-label="Bold" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("bold")}>
            <Bold size={14} strokeWidth={2.6} />
          </button>
          <button type="button" className={btn} title="Italic (⌘I)" aria-label="Italic" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("italic")}>
            <Italic size={14} />
          </button>
          {bullets === "toggle" && (
            <button type="button" className={btn} title="Bullet point" aria-label="Bullet point" onMouseDown={(e) => e.preventDefault()} onClick={toggleBullet}>
              <List size={15} />
            </button>
          )}
          {bullets !== "none" && (
            <button type="button" className={btn} title="Add text on the right side (date, grade, year)" onMouseDown={(e) => e.preventDefault()} onClick={insertRight}>
              <CornerDownRight size={14} /> Right side
            </button>
          )}
          {chips.length > 0 && <span className="mx-1 h-4 w-px shrink-0 bg-line" />}
          {chips.map((c) => (
            <button key={c.label} type="button" className={clsx(btn, "border border-dashed border-line")} onMouseDown={(e) => e.preventDefault()} onClick={() => addChip(c)}>
              <Plus size={12} /> {c.label}
            </button>
          ))}
        </div>
        <div className="relative">
          {!value.trim() && !focused && placeholder && (
            <div className="pointer-events-none absolute inset-0 whitespace-pre-line px-3 py-2 text-base leading-relaxed text-ink-soft/60 sm:text-sm">{placeholder}</div>
          )}
          <div
            ref={ref}
            role="textbox"
            aria-multiline="true"
            aria-label={label ?? placeholder}
            contentEditable
            suppressContentEditableWarning
            onInput={emit}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={onKeyDown}
            onPaste={(e) => {
              // paste as plain text so foreign formatting doesn't leak in
              e.preventDefault();
              document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
            }}
            className={clsx("rt-field px-3 py-2 text-sm leading-relaxed text-ink outline-none", bullets === "all" && "rt-all")}
            style={{ minHeight }}
          />
        </div>
      </div>
    </div>
  );
}
