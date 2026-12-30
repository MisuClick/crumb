"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidthClass = "max-w-lg",
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="fixed inset-0 bg-cocoa/40 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />
      <div
        className={`relative z-10 flex max-h-[92dvh] w-full ${maxWidthClass} flex-col rounded-t-3xl border border-border-warm bg-surface shadow-xl sm:mx-4 sm:rounded-3xl`}
      >
        {/* Mobile drag handle indicator */}
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-border-warm sm:hidden" />

        <div className="flex items-start justify-between gap-3 border-b border-border-warm px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-cocoa">
              {title}
            </h2>
            {description && (
              <p className="mt-0.5 text-xs text-cocoa-soft">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-cocoa-soft transition-colors hover:bg-surface-muted hover:text-cocoa"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
