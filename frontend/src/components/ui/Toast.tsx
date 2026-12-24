'use client';

import React from 'react';
import { CheckCircle, WarningCircle, Warning, Info, X } from '@phosphor-icons/react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-6 right-6 z-[100] flex w-full max-w-sm flex-col gap-2.5"
    >
      {toasts.map((t) => {
        const isSuccess = t.type === 'success';
        const isError = t.type === 'error';
        const isWarning = t.type === 'warning';

        return (
          <div
            key={t.id}
            role="alert"
            className={`modal-panel-enter pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-modal backdrop-blur-md transition-all duration-300 ${
              isSuccess
                ? 'border-brand-700 bg-[#0b261c]/95 text-white'
                : isError
                  ? 'border-rose-700 bg-rose-950/95 text-white'
                  : isWarning
                    ? 'border-amber-700 bg-amber-950/95 text-white'
                    : 'border-slate-700 bg-slate-900/95 text-white'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {isSuccess && <CheckCircle size={20} weight="fill" className="text-brand-300" />}
              {isError && <WarningCircle size={20} weight="fill" className="text-rose-400" />}
              {isWarning && <Warning size={20} weight="fill" className="text-amber-400" />}
              {!isSuccess && !isError && !isWarning && (
                <Info size={20} weight="fill" className="text-sky-400" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h4 className="font-display text-sm font-bold leading-tight">{t.title}</h4>
              {t.message && (
                <p className="mt-1 text-xs leading-snug text-white/80">{t.message}</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="cursor-pointer rounded-lg p-1 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Fechar notificação"
            >
              <X size={14} weight="bold" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
