"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Download, FileUp, FolderOpen, Home, LayoutTemplate, Plus, Share, SquarePlus, X } from "lucide-react";
import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { useHydrated, useResumeStore } from "@/lib/store";

/**
 * Phone-only bottom tab bar, like a native app: Home, Templates, a big Create button,
 * Convert and My resumes. Hidden from md up, where the header links take over.
 */
export function MobileNav() {
  const path = usePathname();
  const hydrated = useHydrated();
  const count = useResumeStore((s) => s.resumes.length);

  const item = "flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition active:scale-95";
  const on = "text-crimson";
  const off = "text-ink-soft";
  // Already on My resumes: open the chooser / import in place instead of re-navigating
  const local = (action: "new" | "convert") => (e: MouseEvent) => {
    if (path !== "/resumes") return;
    e.preventDefault();
    window.dispatchEvent(new CustomEvent("crimson:action", { detail: action }));
  };

  return (
    <>
      {/* Keeps the last content clear of the fixed bar */}
      <div className="h-[calc(4.25rem+env(safe-area-inset-bottom))] bg-white md:hidden" aria-hidden />
      <InstallPrompt />
      <nav
        aria-label="App"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line/80 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto flex h-[4.25rem] max-w-md items-stretch px-2">
          <Link href="/" className={clsx(item, path === "/" ? on : off)} aria-current={path === "/" ? "page" : undefined}>
            <Home size={21} strokeWidth={path === "/" ? 2.4 : 2} />
            Home
          </Link>
          <Link href="/#templates" className={clsx(item, off)}>
            <LayoutTemplate size={21} />
            Templates
          </Link>
          <div className="flex flex-1 items-center justify-center">
            <Link
              href="/resumes?new=1"
              onClick={local("new")}
              aria-label="Create a new resume"
              className="-mt-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-crimson text-white shadow-[0_10px_24px_-8px_rgb(165_28_48/0.75)] ring-4 ring-white transition active:scale-95"
            >
              <Plus size={26} strokeWidth={2.4} />
            </Link>
          </div>
          <Link href="/resumes?convert=1" onClick={local("convert")} className={clsx(item, off)}>
            <FileUp size={21} />
            Convert
          </Link>
          <Link
            href="/resumes"
            className={clsx(item, "relative", path === "/resumes" ? on : off)}
            aria-current={path === "/resumes" ? "page" : undefined}
          >
            <FolderOpen size={21} strokeWidth={path === "/resumes" ? 2.4 : 2} />
            My resumes
            {hydrated && count > 0 && (
              <span className="absolute right-[calc(50%-1.25rem)] top-1 rounded-full bg-crimson px-1.5 text-[10px] font-semibold leading-4 text-white">
                {count}
              </span>
            )}
          </Link>
        </div>
      </nav>
    </>
  );
}

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const DISMISSED = "crimson-install-dismissed";

function readDismissed() {
  try {
    return localStorage.getItem(DISMISSED) === "1";
  } catch {
    return false;
  }
}

/** "Install the app" card: the browser's own prompt on Android, Add to Home Screen steps on iPhone. */
function InstallPrompt() {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [show, setShow] = useState(false);
  const [steps, setSteps] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone || readDismissed()) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);

    const ua = navigator.userAgent;
    const isIos = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
    // Show after a short pause so it never competes with the first screen
    const t = setTimeout(() => {
      setIos(isIos);
      setShow(true);
    }, 4000);
    return () => {
      clearTimeout(t);
      window.removeEventListener("beforeinstallprompt", onPrompt);
    };
  }, []);

  const dismiss = () => {
    setShow(false);
    try {
      localStorage.setItem(DISMISSED, "1");
    } catch {}
  };

  const install = async () => {
    if (event) {
      await event.prompt();
      const { outcome } = await event.userChoice;
      if (outcome === "accepted") dismiss();
      setEvent(null);
    } else if (ios) setSteps(true);
  };

  const visible = show && (!!event || ios);

  return (
    <>
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            className="fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 flex items-center gap-3 rounded-2xl border border-line bg-white p-3 shadow-[0_16px_40px_-16px_rgb(28_25_23/0.4)] md:hidden"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="" width={40} height={40} className="h-10 w-10 rounded-xl" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-tight">Get the app</p>
              <p className="text-xs text-ink-soft">Opens full screen · free · no app store</p>
            </div>
            <button onClick={install} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-crimson px-3.5 text-sm font-semibold text-white active:scale-95">
              <Download size={15} /> Install
            </button>
            <button onClick={dismiss} aria-label="Not now" className="flex h-9 w-9 items-center justify-center rounded-full text-ink-soft active:bg-ink/5">
              <X size={17} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <BottomSheet open={steps} onClose={() => setSteps(false)} eyebrow="Install on iPhone" title="Add Crimson Resume to your Home Screen">
        <ol className="space-y-3 text-sm">
          <li className="flex items-center gap-3 rounded-2xl bg-paper p-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0a84ff] shadow-sm">
              <Share size={18} />
            </span>
            <span>
              Tap <b>Share</b> in Safari&apos;s toolbar.
            </span>
          </li>
          <li className="flex items-center gap-3 rounded-2xl bg-paper p-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-ink shadow-sm">
              <SquarePlus size={18} />
            </span>
            <span>
              Choose <b>Add to Home Screen</b>, then <b>Add</b>.
            </span>
          </li>
        </ol>
        <p className="mt-4 text-xs text-ink-soft">It opens full screen like an app. Your resumes stay saved on this phone.</p>
        <button
          onClick={() => {
            setSteps(false);
            dismiss();
          }}
          className="mt-5 h-12 w-full rounded-2xl bg-ink font-semibold text-white active:scale-[0.99]"
        >
          Got it
        </button>
      </BottomSheet>
    </>
  );
}
