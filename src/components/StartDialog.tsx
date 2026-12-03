"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { FilePlus2, Sparkles, X } from "lucide-react";
import { useResumeStore } from "@/lib/store";
import { TEMPLATES } from "@/lib/templates";
import type { TemplateId } from "@/lib/types";

/** Asks whether to start from example content or blank, then opens the editor. */
export function StartDialog({ templateId, onClose }: { templateId: TemplateId | null; onClose: () => void }) {
  const router = useRouter();
  const create = useResumeStore((s) => s.create);

  const start = (withSample: boolean) => {
    if (!templateId) return;
    create(templateId, withSample);
    router.push("/editor");
  };

  return (
    <AnimatePresence>
      {templateId && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Start a new resume"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            initial={{ y: 24, scale: 0.97, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 12, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-widest text-crimson">{TEMPLATES[templateId].name} template</p>
                <h2 className="mt-1 font-display text-2xl font-semibold">How would you like to start?</h2>
              </div>
              <button onClick={onClose} aria-label="Close" className="rounded-md p-1 text-ink-soft hover:bg-ink/5">
                <X size={18} />
              </button>
            </div>
            <div className="grid gap-3">
              <button
                onClick={() => start(true)}
                className="group flex items-start gap-4 rounded-xl border border-line p-4 text-left transition hover:border-crimson hover:bg-crimson-soft/40"
              >
                <Sparkles className="mt-0.5 shrink-0 text-crimson" size={20} />
                <span>
                  <span className="block font-medium">Start with example content</span>
                  <span className="text-sm text-ink-soft">See how a strong resume reads, then replace it with your own.</span>
                </span>
              </button>
              <button
                onClick={() => start(false)}
                className="group flex items-start gap-4 rounded-xl border border-line p-4 text-left transition hover:border-crimson hover:bg-crimson-soft/40"
              >
                <FilePlus2 className="mt-0.5 shrink-0 text-crimson" size={20} />
                <span>
                  <span className="block font-medium">Start blank</span>
                  <span className="text-sm text-ink-soft">Empty sections ready for your details.</span>
                </span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
