"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Resume, TemplateId } from "./types";
import { blankResume, sampleResume } from "./sample";
import { uid } from "./resume-utils";

interface ResumeState {
  resumes: Resume[];
  activeId: string | null;
  create: (templateId: TemplateId, withSample: boolean) => string;
  duplicate: (id: string) => string | null;
  remove: (id: string) => void;
  setActive: (id: string) => void;
  /** Mutate a copy of the resume; updatedAt is bumped automatically. */
  update: (id: string, recipe: (draft: Resume) => void) => void;
  importResume: (resume: Resume) => string;
}

export const useResumeStore = create<ResumeState>()(
  persist(
    (set, get) => ({
      resumes: [],
      activeId: null,
      create: (templateId, withSample) => {
        const r = withSample ? sampleResume(templateId) : blankResume(templateId);
        set((s) => ({ resumes: [r, ...s.resumes], activeId: r.id }));
        return r.id;
      },
      duplicate: (id) => {
        const src = get().resumes.find((r) => r.id === id);
        if (!src) return null;
        const now = Date.now();
        const copy: Resume = { ...structuredClone(src), id: uid(), name: `${src.name} (copy)`, createdAt: now, updatedAt: now };
        set((s) => ({ resumes: [copy, ...s.resumes] }));
        return copy.id;
      },
      remove: (id) =>
        set((s) => ({
          resumes: s.resumes.filter((r) => r.id !== id),
          activeId: s.activeId === id ? null : s.activeId,
        })),
      setActive: (id) => set({ activeId: id }),
      update: (id, recipe) =>
        set((s) => ({
          resumes: s.resumes.map((r) => {
            if (r.id !== id) return r;
            const draft = structuredClone(r);
            recipe(draft);
            draft.updatedAt = Date.now();
            return draft;
          }),
        })),
      importResume: (resume) => {
        const now = Date.now();
        const r: Resume = { ...resume, id: uid(), createdAt: now, updatedAt: now };
        set((s) => ({ resumes: [r, ...s.resumes], activeId: r.id }));
        return r.id;
      },
    }),
    {
      name: "harvard-resume-builder:v1",
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
);

/** True once the persisted state has been read from localStorage (always false on the server). */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    (cb) => useResumeStore.persist.onFinishHydration(cb),
    () => useResumeStore.persist.hasHydrated(),
    () => false,
  );
}
