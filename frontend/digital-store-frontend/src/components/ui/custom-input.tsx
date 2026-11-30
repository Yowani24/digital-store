"use client";

import React, { forwardRef, useId } from "react";
import type { FieldError } from "react-hook-form";

type Accent = "indigo" | "violet" | "cyan";

const FOCUS_CLASS: Record<Accent, string> = {
  indigo: "focus:border-indigo-400",
  violet: "focus:border-violet-400",
  cyan: "focus:border-cyan-400",
};

export interface CustomInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "className"
> {
  label: string;
  icon?: React.ReactNode;
  error?: FieldError | string;
  hint?: string;
  accent?: Accent;
  labelAddon?: React.ReactNode;
  mono?: boolean;
  className?: string;
}

export const CustomInput = forwardRef<HTMLInputElement, CustomInputProps>(
  function CustomInput(
    {
      label,
      icon,
      error,
      hint,
      accent = "indigo",
      labelAddon,
      mono = false,
      className = "",
      id,
      type = "text",
      autoComplete = "off",
      ...inputProps
    },
    ref,
  ) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = `${inputId}-error`;
    const hintId = `${inputId}-hint`;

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
            htmlFor={inputId}
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300"
          >
            {icon}
            {label}
          </label>
          {labelAddon}
        </div>

        <input
          {...inputProps}
          ref={ref}
          id={inputId}
          type={type}
          autoComplete={autoComplete}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={[
            "h-11 w-full rounded-lg border bg-white/5 px-3.5 text-sm text-white",
            "placeholder:text-slate-500 transition-colors focus:outline-none",
            "disabled:cursor-not-allowed disabled:opacity-50",
            mono ? "font-mono" : "",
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
  },
);
