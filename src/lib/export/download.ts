"use client";

import type { Resume } from "../types";
import { fileBaseName } from "../resume-utils";
import { notifyDownloaded } from "../support";

function save(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// The exporters are loaded on demand so they don't weigh down the editor.
export async function downloadPdf(resume: Resume) {
  const { resumeToPdfBlob } = await import("./pdf");
  save(await resumeToPdfBlob(resume), `${fileBaseName(resume)}.pdf`);
  notifyDownloaded("pdf");
}

export async function downloadDocx(resume: Resume) {
  const { resumeToDocxBlob } = await import("./docx");
  save(await resumeToDocxBlob(resume), `${fileBaseName(resume)}.docx`);
  notifyDownloaded("docx");
}

export function downloadJson(resume: Resume) {
  const blob = new Blob([JSON.stringify(resume, null, 2)], { type: "application/json" });
  save(blob, `${fileBaseName(resume)}.json`);
}
