"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { Resume } from "@/lib/types";
import { PAGE_DIMENSIONS } from "@/lib/templates";
import { ResumeDocument } from "./ResumeDocument";

const PX_PER_IN = 96;

/**
 * Renders a resume at real size and scales it down to fit the container width.
 * `clip` limits the height to the first page (for thumbnails).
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

  useLayoutEffect(() => {
    const el = wrap.current;
    const content = inner.current;
    if (!el || !content) return;
    const measure = () => {
      const s = el.clientWidth / pageW;
      setScale(s);
      setHeight((clip ? page.height * PX_PER_IN : content.offsetHeight) * s);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    ro.observe(content);
    return () => ro.disconnect();
  }, [pageW, page.height, clip]);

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
