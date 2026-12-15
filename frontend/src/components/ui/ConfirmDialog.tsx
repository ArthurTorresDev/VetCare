'use client';

import React from 'react';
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
  if (!shouldRender) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className={`fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 ${backdropAnimationClass}`}
    >
      <div className={`bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 ${panelAnimationClass}`}>
        <div className="flex items-center gap-3 mb-3">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
              isDestructive ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
            }`}
          >
            {isDestructive ? (
              <Warning size={22} weight="duotone" />
            ) : (
              <Question size={22} weight="duotone" />
            )}
          </div>
          <h3 id="confirm-dialog-title" className="text-base font-bold text-slate-800">
            {title}
          </h3>
        </div>

        <p className="text-xs text-slate-500 mb-6 leading-relaxed">{message}</p>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer transition-colors disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer transition-colors inline-flex items-center gap-1.5 disabled:opacity-75 ${
              isDestructive
                ? 'bg-rose-600 hover:bg-rose-700 shadow-sm shadow-rose-600/20'
                : 'bg-emerald-600 hover:bg-emerald-700 shadow-sm shadow-emerald-600/20'
            }`}
          >
            {isLoading && <i className="ph ph-spinner animate-spin text-sm"></i>}
            {isLoading ? loadingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
