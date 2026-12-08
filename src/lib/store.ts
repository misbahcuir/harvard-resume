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
  /** Undo / redo history per resume (in memory only, not saved). */
  past: Record<string, Resume[]>;
  future: Record<string, Resume[]>;
  undo: (id: string) => void;
  redo: (id: string) => void;
}

const HISTORY_LIMIT = 100;
/** Edits closer together than this are one undo step (a burst of typing). */
const GROUP_MS = 700;
const lastEdit: Record<string, number> = {};

/**
 * localStorage that never throws. Some browsers block storage (strict privacy modes, embedded
 * frames, full disks); the app then keeps working for the session instead of getting stuck.
 */
const memory = new Map<string, string>();
const safeStorage = {
  getItem(name: string): string | null {
    try {
      return window.localStorage.getItem(name) ?? memory.get(name) ?? null;
    } catch {
      return memory.get(name) ?? null;
    }
  },
  setItem(name: string, value: string): void {
    memory.set(name, value);
    try {
      window.localStorage.setItem(name, value);
    } catch {
      /* blocked or full: the in-memory copy keeps this session working */
    }
  },
  removeItem(name: string): void {
    memory.delete(name);
    try {
      window.localStorage.removeItem(name);
    } catch {
      /* ignore */
    }
  },
};

export const useResumeStore = create<ResumeState>()(
  persist(
    (set, get) => ({
      resumes: [],
      activeId: null,
      past: {},
      future: {},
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
        set((s) => {
          const current = s.resumes.find((r) => r.id === id);
          if (!current) return s;
          const draft = structuredClone(current);
          recipe(draft);
          draft.updatedAt = Date.now();
          // Start a new undo step unless this edit continues a burst of typing
          const now = Date.now();
          const newStep = now - (lastEdit[id] ?? 0) > GROUP_MS;
          lastEdit[id] = now;
          const past = newStep ? [...(s.past[id] ?? []), current].slice(-HISTORY_LIMIT) : (s.past[id] ?? []);
          return {
            resumes: s.resumes.map((r) => (r.id === id ? draft : r)),
            past: { ...s.past, [id]: past },
            future: { ...s.future, [id]: [] },
          };
        }),
      undo: (id) =>
        set((s) => {
          const past = s.past[id] ?? [];
          const current = s.resumes.find((r) => r.id === id);
          if (!past.length || !current) return s;
          const prev = past[past.length - 1];
          lastEdit[id] = 0;
          return {
            resumes: s.resumes.map((r) => (r.id === id ? { ...prev, updatedAt: Date.now() } : r)),
            past: { ...s.past, [id]: past.slice(0, -1) },
            future: { ...s.future, [id]: [current, ...(s.future[id] ?? [])].slice(0, HISTORY_LIMIT) },
          };
        }),
      redo: (id) =>
        set((s) => {
          const future = s.future[id] ?? [];
          const current = s.resumes.find((r) => r.id === id);
          if (!future.length || !current) return s;
          const next = future[0];
          lastEdit[id] = 0;
          return {
            resumes: s.resumes.map((r) => (r.id === id ? { ...next, updatedAt: Date.now() } : r)),
            past: { ...s.past, [id]: [...(s.past[id] ?? []), current].slice(-HISTORY_LIMIT) },
            future: { ...s.future, [id]: future.slice(1) },
          };
        }),
      importResume: (resume) => {
        const now = Date.now();
        const r: Resume = { ...resume, id: uid(), createdAt: now, updatedAt: now };
        set((s) => ({ resumes: [r, ...s.resumes], activeId: r.id }));
        return r.id;
      },
    }),
    {
      name: "harvard-resume-builder:v1",
      storage: createJSONStorage(() => safeStorage),
      version: 1,
      // Only the resumes are saved; undo history stays in memory.
      partialize: (s) => ({ resumes: s.resumes, activeId: s.activeId }),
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
