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
  closeOnBackdropClick?: boolean;
  showCloseButton?: boolean;
}

const SIZE_CLASS: Record<NonNullable<CustomModalProps["size"]>, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
};
const ModalDialog: React.FC<CustomModalProps> = ({
  onClose,
  title,
  description,
  children,
  size = "md",
  closeOnBackdropClick = true,
  showCloseButton = true,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const uid = useId();
  const titleId = `${uid}-title`;
  const descriptionId = `${uid}-description`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    dialog.showModal();

    return () => {
      if (dialog.open) dialog.close();
      // Devolve o foco para quem abriu o modal (ex.: o botão que o acionou).
      previouslyFocused?.focus?.();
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
      className={`m-auto w-[calc(100%-2rem)] ${SIZE_CLASS[size]} overflow-visible bg-transparent p-0 text-slate-100 opacity-100 scale-100 transition duration-150 starting:opacity-0 starting:scale-95 backdrop:bg-slate-950/70 backdrop:backdrop-blur-sm`}
    >
      <div className="rounded-2xl p-px bg-linear-to-br from-indigo-500/50 via-violet-500/30 to-cyan-400/50 shadow-2xl shadow-black/50">
        <div className="relative flex max-h-[calc(100dvh-2rem-2px)] flex-col overflow-hidden rounded-[15px] bg-slate-950/95">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full opacity-30 blur-3xl"
            style={{
              background:
                "radial-gradient(circle, rgba(99,102,241,0.7), rgba(34,211,238,0.2) 65%, transparent)",
            }}
          />

          {/* Cabeçalho */}
          <header className="relative flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-6 py-3">
            <div className="">
              <h2
                id={titleId}
                className="text-base font-extrabold tracking-tight text-red-500"
              >
                {title}
              </h2>
            </div>

            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar"
                className="-mr-2 -mt-1 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </header>

          <div className="relative min-h-0 flex-1 overflow-y-auto p-4">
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
