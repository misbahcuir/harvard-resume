"use client";

import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { X } from "lucide-react";
import clsx from "clsx";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";

const PHONE = "(max-width: 639px)";

/** True on phone-width screens (and false during server render). */
export function useIsPhone() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(PHONE);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(PHONE).matches,
    () => false,
  );
}

/**
 * App-style sheet: slides up from the bottom on phones (swipe down or tap outside to close),
 * a centered dialog on larger screens.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  eyebrow,
  description,
  children,
  className,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  wide?: boolean;
}) {
  const phone = useIsPhone();

  // Escape closes; the page behind doesn't scroll while the sheet is open
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 90 || info.velocity.y > 500) onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/40 backdrop-blur-[2px] sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={clsx(
              "relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:rounded-2xl",
              wide ? "sm:max-w-lg" : "sm:max-w-md",
            )}
            initial={phone ? { y: "100%" } : { y: 24, scale: 0.97, opacity: 0 }}
            animate={phone ? { y: 0 } : { y: 0, scale: 1, opacity: 1 }}
            exit={phone ? { y: "100%" } : { y: 12, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 38 }}
            drag={phone ? "y" : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={onDragEnd}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Grab handle (phones) */}
            <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden>
              <span className="h-1.5 w-10 rounded-full bg-ink/15" />
            </div>
            <div className="flex items-start justify-between gap-4 px-5 pt-3 sm:px-6 sm:pt-6">
              <div className="min-w-0">
                {eyebrow && <p className="text-xs font-medium uppercase tracking-widest text-crimson">{eyebrow}</p>}
                <h2 className="mt-0.5 font-display text-xl font-semibold sm:text-2xl">{title}</h2>
                {description && <div className="mt-1 text-sm text-ink-soft">{description}</div>}
              </div>
              <button
                onClick={onClose}
                aria-label="Close"
                className="-mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper text-ink-soft hover:bg-ink/5 hover:text-ink"
              >
                <X size={18} />
              </button>
            </div>
            {/* Content scrolls; dragging it doesn't close the sheet */}
            <div
              className={clsx("min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,calc(env(safe-area-inset-bottom)+0.75rem))] pt-4 sm:px-6 sm:pb-6", className)}
              onPointerDown={(e) => e.stopPropagation()}
            >
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
