"use client";

import React, { forwardRef, useId } from "react";
import type { FieldError } from "react-hook-form";

type Accent = "indigo" | "violet" | "cyan";

const FOCUS_CLASS: Record<Accent, string> = {
  indigo: "focus:border-indigo-400",
  violet: "focus:border-violet-400",
  cyan: "focus:border-cyan-400",
};

export interface CustomTextareaProps extends Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  "className"
> {
  label: string;
  icon?: React.ReactNode;
  error?: FieldError | string;
  hint?: string;
  accent?: Accent;
  labelAddon?: React.ReactNode;
  resizable?: boolean;
  className?: string;
}
export const CustomTextarea = forwardRef<
  HTMLTextAreaElement,
  CustomTextareaProps
>(function CustomTextarea(
  {
    label,
    icon,
    error,
    hint,
    accent = "violet",
    labelAddon,
    resizable = false,
    className = "",
    id,
    rows = 3,
    ...textareaProps
  },
  ref,
) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const errorId = `${textareaId}-error`;
  const hintId = `${textareaId}-hint`;

  const invalid = !!error;
  const errorMessage = typeof error === "string" ? error : error?.message;
  const showHint = !!hint && !invalid;

  const describedBy =
    [invalid ? errorId : null, showHint ? hintId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className={`relative space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={textareaId}
          className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300"
        >
          {icon}
          {label}
        </label>
        {labelAddon}
      </div>

      <textarea
        {...textareaProps}
        ref={ref}
        id={textareaId}
        rows={rows}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        className={[
          "w-full rounded-lg border bg-white/5 p-3.5 text-sm text-white",
          "placeholder:text-slate-500 transition-colors focus:outline-none",
          "disabled:cursor-not-allowed disabled:opacity-50",
          resizable ? "resize-y" : "resize-none",
          invalid ? "border-rose-400/70" : "border-white/10",
          FOCUS_CLASS[accent],
        ].join(" ")}
      />

      {invalid && errorMessage && (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium text-rose-400"
        >
          {errorMessage}
        </p>
      )}

      {showHint && (
        <p id={hintId} className="text-xs text-slate-500">
          {hint}
        </p>
      )}
    </div>
  );
});
