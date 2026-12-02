"use client";

import React, { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export interface CustomModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: React.ReactNode;
  size?: "sm" | "md" | "lg";
  variant?: "default" | "bottom-sheet";
  closeOnBackdropClick?: boolean;
  showCloseButton?: boolean;
}

const SIZE_CLASS: Record<NonNullable<CustomModalProps["size"]>, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

const lockPageScroll = () => {
  const { body, documentElement } = document;
  const scrollY = window.scrollY;
  const scrollbarWidth = Math.max(
    0,
    window.innerWidth - documentElement.clientWidth,
  );
  const bodyPaddingRight =
    Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;
  const previousStyles = {
    htmlOverflow: documentElement.style.overflow,
    bodyOverflow: body.style.overflow,
    bodyPosition: body.style.position,
    bodyTop: body.style.top,
    bodyLeft: body.style.left,
    bodyRight: body.style.right,
    bodyWidth: body.style.width,
    bodyPaddingRightInline: body.style.paddingRight,
  };

  documentElement.style.overflow = "hidden";
  body.style.overflow = "hidden";
  body.style.position = "fixed";
  body.style.top = `-${scrollY}px`;
  body.style.left = "0";
  body.style.right = "0";
  body.style.width = "100%";
  body.style.paddingRight = `${bodyPaddingRight + scrollbarWidth}px`;

  return () => {
    documentElement.style.overflow = previousStyles.htmlOverflow;
    body.style.overflow = previousStyles.bodyOverflow;
    body.style.position = previousStyles.bodyPosition;
    body.style.top = previousStyles.bodyTop;
    body.style.left = previousStyles.bodyLeft;
    body.style.right = previousStyles.bodyRight;
    body.style.width = previousStyles.bodyWidth;
    body.style.paddingRight = previousStyles.bodyPaddingRightInline;
    window.scrollTo(0, scrollY);
  };
};

const ModalDialog: React.FC<CustomModalProps> = ({
  onClose,
  title,
  description,
  children,
  size = "md",
  variant = "default",
  closeOnBackdropClick = true,
  showCloseButton = true,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const uid = useId();
  const titleId = `${uid}-title`;
  const descriptionId = `${uid}-description`;
  const isBottomSheet = variant === "bottom-sheet";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const unlockPageScroll = lockPageScroll();
    dialog.showModal();

    return () => {
      if (dialog.open) dialog.close();
      unlockPageScroll();
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (closeOnBackdropClick && event.target === event.currentTarget)
          onClose();
      }}
      className={`${
        isBottomSheet
          ? "fixed inset-x-0 bottom-0 top-auto m-0 max-h-[88dvh] w-full max-w-none md:inset-y-0 md:m-auto md:w-[calc(100%-2rem)] md:max-w-2xl"
          : `m-auto w-[calc(100%-2rem)] ${SIZE_CLASS[size]}`
      } overflow-visible bg-transparent p-0 text-slate-100 opacity-100 scale-100 transition duration-150 starting:opacity-0 starting:scale-95 backdrop:bg-slate-950/70 backdrop:backdrop-blur-sm`}
    >
      <div
        className={
          isBottomSheet
            ? "rounded-t-2xl bg-white shadow-2xl md:rounded-2xl"
            : "rounded-2xl bg-linear-to-br from-indigo-500/50 via-violet-500/30 to-cyan-400/50 p-px shadow-2xl shadow-black/50"
        }
      >
        <div
          className={`relative flex ${
            isBottomSheet
              ? "max-h-[88dvh] flex-col overflow-hidden rounded-t-2xl bg-white md:rounded-2xl"
              : "max-h-[calc(100dvh-2rem-2px)] flex-col overflow-hidden rounded-[15px] bg-slate-950/95"
          }`}
        >
          {!isBottomSheet && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full opacity-30 blur-3xl"
              style={{
                background:
                  "radial-gradient(circle, rgba(99,102,241,0.7), rgba(34,211,238,0.2) 65%, transparent)",
              }}
            />
          )}

          {/* Cabeçalho */}
          <header
            className={`relative flex shrink-0 items-start justify-between gap-4 border-b px-5 py-4 sm:px-6 ${
              isBottomSheet
                ? "border-slate-100"
                : "border-white/10"
            }`}
          >
            <div className="space-y-1">
              <h2
                id={titleId}
                className={`text-lg font-bold tracking-tight ${
                  isBottomSheet ? "text-slate-900" : "text-white"
                }`}
              >
                {title}
              </h2>
              {description && (
                <p
                  id={descriptionId}
                  className={`text-sm ${
                    isBottomSheet ? "text-slate-500" : "text-slate-400"
                  }`}
                >
                  {description}
                </p>
              )}
            </div>

            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className={`-mr-2 -mt-1 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                  isBottomSheet
                    ? "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    : "text-slate-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </header>

          <div
            className={`scrollBarStyles relative min-h-0 flex-1 overflow-y-auto overscroll-y-contain ${
              isBottomSheet ? "p-0" : "p-4 sm:p-5"
            }`}
          >
            {children}
          </div>
        </div>
      </div>
    </dialog>
  );
};

const subscribe = () => () => {};

const useIsClient = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

export const CustomModal: React.FC<CustomModalProps> = (props) => {
  const isClient = useIsClient();

  // O portal só existe no navegador; no servidor (SSR) não renderiza nada.
  if (!isClient || !props.open) return null;
  return createPortal(<ModalDialog {...props} />, document.body);
};
