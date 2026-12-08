"use client";

import clsx from "clsx";
import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg" }
>(function Button({ variant = "secondary", size = "md", className, ...props }, ref) {
  return (
    <button
      ref={ref}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson",
        size === "sm" && "h-8 px-3 text-sm",
        size === "md" && "h-11 px-4 text-sm pointer-fine:h-10",
        size === "lg" && "h-12 px-6 text-base",
        variant === "primary" && "bg-crimson text-white shadow-sm hover:bg-crimson-dark",
        variant === "secondary" && "border border-line bg-white text-ink hover:border-ink/30 hover:bg-paper",
        variant === "ghost" && "text-ink-soft hover:bg-ink/5 hover:text-ink",
        variant === "danger" && "text-red-700 hover:bg-red-50",
        className,
      )}
      {...props}
    />
  );
});

const fieldBase =
  "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-soft/60 transition focus:border-crimson focus:outline-none focus:ring-2 focus:ring-crimson/15";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={clsx(fieldBase, "h-11 pointer-fine:h-10", props.className)} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={4} {...props} className={clsx(fieldBase, "resize-y leading-relaxed", props.className)} />;
}

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={clsx("block", className)}>
      <span className="mb-1.5 block text-xs font-medium tracking-wide text-ink-soft">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-soft/70">{hint}</span>}
    </label>
  );
}

export function IconButton({ label, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={clsx(
        "inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-soft active:bg-ink/10 pointer-fine:h-8 pointer-fine:w-8 pointer-fine:rounded-md transition hover:bg-ink/5 hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent",
        className,
      )}
      {...props}
    />
  );
}
