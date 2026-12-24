'use client';

import React, { useEffect } from 'react';
import { Warning, Question } from '@phosphor-icons/react';
import { useModalPresence } from '../../hooks/useModalPresence';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loadingLabel?: string;
  isLoading?: boolean;
  isDestructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  loadingLabel = 'Processando...',
  isLoading = false,
  isDestructive = false,
  onConfirm,
  onCancel,
}) => {
  const { shouldRender, backdropAnimationClass, panelAnimationClass } = useModalPresence(isOpen);

  useEffect(() => {
    if (!isOpen || isLoading) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isLoading, onCancel]);

  if (!shouldRender) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className={`fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm ${backdropAnimationClass}`}
    >
      <div
        className={`w-full max-w-sm rounded-3xl border border-line bg-surface p-6 shadow-modal ${panelAnimationClass}`}
      >
        <div className="mb-3 flex items-center gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              isDestructive ? 'bg-rose-50 text-rose-600' : 'bg-brand-subtle text-brand-text'
            }`}
          >
            {isDestructive ? (
              <Warning size={22} weight="duotone" aria-hidden="true" />
            ) : (
              <Question size={22} weight="duotone" aria-hidden="true" />
            )}
          </div>
          <h3
            id="confirm-dialog-title"
            className="font-display text-base font-extrabold text-content-strong"
          >
            {title}
          </h3>
        </div>

        <p className="mb-6 text-xs leading-relaxed text-content-secondary sm:text-sm">{message}</p>

        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="cursor-pointer rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-bold text-content-secondary transition-colors hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`vc-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-75 ${
              isDestructive
                ? 'bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-500'
                : 'bg-brand-primary shadow-brand hover:bg-brand-hover focus-visible:ring-brand'
            }`}
          >
            {isLoading && <i className="ph ph-spinner animate-spin text-sm" aria-hidden="true"></i>}
            {isLoading ? loadingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
