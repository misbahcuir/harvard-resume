/** Where "Buy me a coffee" points. */
export const SUPPORT_URL = "https://www.supportkori.com/misbu";

const EVENT = "crimson:downloaded";
const HIDE_KEY = "support-prompt-hidden";

/** Called after a PDF / Word file is saved; the SupportPrompt listens for it. */
export function notifyDownloaded(kind: "pdf" | "docx") {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(EVENT, { detail: { kind } }));
}

export function onDownloaded(cb: (kind: "pdf" | "docx") => void): () => void {
  const h = (e: Event) => cb((e as CustomEvent<{ kind: "pdf" | "docx" }>).detail.kind);
  window.addEventListener(EVENT, h);
  return () => window.removeEventListener(EVENT, h);
}

export function supportPromptHidden(): boolean {
  try {
    return localStorage.getItem(HIDE_KEY) === "1";
  } catch {
    return false;
  }
}

export function hideSupportPrompt() {
  try {
    localStorage.setItem(HIDE_KEY, "1");
  } catch {}
}
