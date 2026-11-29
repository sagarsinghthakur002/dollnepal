"use client";

import { useEffect, useId, useRef } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";

/**
 * Accessible confirmation modal built on the native <dialog> element, which gives us a focus trap,
 * Escape-to-close, a backdrop and top-layer rendering for free.
 * Focus starts on the safe (Cancel) button so Enter never confirms a destructive action by accident.
 */
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "danger",
  busy = false,
  error,
  confirmDisabled = false,
  onConfirm,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  description?: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "danger" | "default";
  busy?: boolean;
  error?: string | null;
  /** Extra condition before Confirm is enabled (e.g. a typed confirmation). */
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onClose: () => void;
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    if (!dialog.open) dialog.showModal();
    // Land on the text field when there is one (e.g. phone confirmation), otherwise on the safe Cancel button.
    (dialog.querySelector<HTMLElement>("input") ?? cancelRef.current)?.focus();
    return () => {
      if (dialog.open) dialog.close();
      previouslyFocused?.focus?.(); // hand focus back to whatever opened the dialog
    };
  }, [open]);

  const danger = tone === "danger";

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      // Escape: let the parent close it, but never while a request is running.
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      // Clicking the dimmed backdrop (the <dialog> itself, outside the panel) closes it.
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-white p-0 text-neutral-900 shadow-soft backdrop:bg-black/50 backdrop:backdrop-blur-[2px]"
    >
      {open && (
        <div className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                danger ? "bg-red-50 text-red-600" : "bg-brand-pink-50 text-brand-pink-600"
              }`}
            >
              <AlertTriangle size={20} aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 id={titleId} className="font-display text-lg font-semibold text-neutral-900">
                {title}
              </h2>
              {description && (
                <div id={descId} className="mt-1 text-sm leading-relaxed text-neutral-600">
                  {description}
                </div>
              )}
            </div>
          </div>

          {children && <div className="mt-4">{children}</div>}

          {error && (
            <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-600">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              ref={cancelRef}
              type="button"
              onClick={onClose}
              disabled={busy}
              className="inline-flex min-h-11 items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold text-neutral-700 ring-1 ring-neutral-200 hover:bg-neutral-50 disabled:opacity-50"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={busy || confirmDisabled}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                danger ? "bg-red-600 hover:bg-red-700" : "brand-gradient-bg"
              }`}
            >
              {busy && <Loader2 size={15} className="animate-spin" aria-hidden />}
              {confirmLabel}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
