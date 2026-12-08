"use client";

import { useRouter } from "next/navigation";
import { FilePlus2, Sparkles } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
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
    onClose(); // close before leaving, so the dialog isn't still open when this page is shown again
    router.push("/editor");
  };

  return (
    <BottomSheet
      open={!!templateId}
      onClose={onClose}
      eyebrow={templateId ? `${TEMPLATES[templateId].name} template` : undefined}
      title="How would you like to start?"
    >
      <div className="grid gap-3">
        <button
          onClick={() => start(true)}
          className="group flex items-start gap-4 rounded-2xl border border-line p-4 text-left transition active:scale-[0.99] hover:border-crimson hover:bg-crimson-soft/40"
        >
          <Sparkles className="mt-0.5 shrink-0 text-crimson" size={20} />
          <span>
            <span className="block font-medium">Start with example content</span>
            <span className="text-sm text-ink-soft">See how a strong resume reads, then replace it with your own.</span>
          </span>
        </button>
        <button
          onClick={() => start(false)}
          className="group flex items-start gap-4 rounded-2xl border border-line p-4 text-left transition active:scale-[0.99] hover:border-crimson hover:bg-crimson-soft/40"
        >
          <FilePlus2 className="mt-0.5 shrink-0 text-crimson" size={20} />
          <span>
            <span className="block font-medium">Start blank</span>
            <span className="text-sm text-ink-soft">Empty sections ready for your details.</span>
          </span>
        </button>
      </div>
    </BottomSheet>
  );
}
