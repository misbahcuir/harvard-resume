"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { Resume } from "@/lib/types";
import { PAGE_DIMENSIONS, styleFor } from "@/lib/templates";
import { ResumeDocument } from "./ResumeDocument";

const PX_PER_IN = 96;

/**
 * Lays the preview out in real pages, the way the PDF does: a block that would run into the
 * bottom margin moves to the next page, below its top margin. Blocks are the elements marked
 * `data-u` in ResumeDocument (an education entry, a heading with its first entry, one bullet
 * line…); `data-ahead` asks for extra room after a block. Returns the number of pages.
 */
function paginate(sheet: HTMLElement, pageH: number, margin: number): number {
  const units = [...sheet.querySelectorAll<HTMLElement>("[data-u]")].filter((u) => !u.parentElement?.closest("[data-u]"));
  for (const u of units) u.style.paddingTop = "";
  sheet.style.minHeight = `${pageH}px`;

  // One layout read for everything; each push then shifts all later blocks by the same amount.
  const boxes = units.map((u) => ({ top: u.offsetTop, h: u.offsetHeight, ahead: Number(u.dataset.ahead ?? 0) }));
  const usable = pageH - 2 * margin;
  let shift = 0;
  let lastBottom = 0;
  units.forEach((u, i) => {
    const { h, ahead } = boxes[i];
    const top = boxes[i].top + shift;
    const page = Math.floor(top / pageH);
    let push = 0;
    if (page > 0 && top < page * pageH + margin) push = page * pageH + margin - top; // starts in a top margin
    else if (top + h + ahead > (page + 1) * pageH - margin && h + ahead <= usable) push = (page + 1) * pageH + margin - top; // would cross into the bottom margin
    if (push > 0) {
      u.style.paddingTop = `${push}px`;
      shift += push;
    }
    lastBottom = top + push + h;
  });

  const pages = Math.max(1, Math.floor(Math.max(0, lastBottom - 1) / pageH) + 1);
  sheet.style.minHeight = `${pages * pageH}px`;
  return pages;
}

/**
 * Renders a resume at real size and scales it down to fit the container width.
 * `clip` limits the height to the first page (for thumbnails). `showPageBreaks` lays the
 * content out in pages like the PDF and marks where each page ends.
 */
export function ScaledSheet({
  resume,
  clip = false,
  showPageBreaks = false,
  className,
}: {
  resume: Resume;
  clip?: boolean;
  showPageBreaks?: boolean;
  className?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [height, setHeight] = useState(0);
  const page = PAGE_DIMENSIONS[resume.pageSize];
  const pageW = page.width * PX_PER_IN;
  const pageH = page.height * PX_PER_IN;
  const margin = styleFor(resume).margin * PX_PER_IN;

  useLayoutEffect(() => {
    const el = wrap.current;
    const content = inner.current;
    if (!el || !content) return;
    const measure = () => {
      const s = el.clientWidth / pageW;
      setScale(s);
      setHeight((clip ? pageH : content.offsetHeight) * s);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(content);
    return () => ro.disconnect();
  }, [pageW, pageH, clip]);

  // Page layout after every change, and again once the resume fonts have loaded (they change line heights)
  useLayoutEffect(() => {
    const sheet = inner.current?.firstElementChild as HTMLElement | null;
    if (!showPageBreaks || !sheet) return;
    paginate(sheet, pageH, margin);
    let live = true;
    document.fonts?.ready.then(() => live && paginate(sheet, pageH, margin));
    return () => {
      live = false;
    };
  }, [resume, showPageBreaks, pageH, margin]);

  return (
    <div ref={wrap} className={className} style={{ height: height || undefined, overflow: "hidden", position: "relative" }}>
      <div
        ref={inner}
        style={{
          width: pageW,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          opacity: scale ? 1 : 0,
          position: "absolute",
          top: 0,
          left: 0,
        }}
      >
        <ResumeDocument resume={resume} showPageBreaks={showPageBreaks} />
      </div>
    </div>
  );
}
