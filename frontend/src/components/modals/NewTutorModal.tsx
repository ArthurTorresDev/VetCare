'use client';

import React, { useEffect } from 'react';
import { formatCpfBR, formatPhoneBR } from '../../utils/masks';

interface NewTutorModalProps {
  isOpen: boolean;
  isEditing?: boolean;
  onClose: () => void;
  name: string;
  setName: (val: string) => void;
  phone: string;
  setPhone: (val: string) => void;
  email: string;
  setEmail: (val: string) => void;
  cpf: string;
  setCpf: (val: string) => void;
  submitting: boolean;
  error: string | null;
  onSubmit: (e: React.FormEvent) => void;
}

export const NewTutorModal: React.FC<NewTutorModalProps> = ({
  isOpen,
  isEditing = false,
  onClose,
  name,
  setName,
  phone,
  setPhone,
  email,
  setEmail,
  cpf,
  setCpf,
  submitting,
  error,
  onSubmit,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const fieldClass =
    'mt-1 w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-content-primary placeholder:text-content-muted transition-colors hover:border-line-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutor-modal-title"
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm modal-backdrop-enter"
    >
      <div className="my-auto max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-line bg-surface p-6 shadow-modal sm:p-7 modal-panel-enter">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text border border-brand-border/60">
              <i className="ph-fill ph-user-plus text-xl" aria-hidden="true" />
            </div>
            <div>
              <h3
                id="tutor-modal-title"
                className="font-display text-lg font-extrabold tracking-tight text-content-strong"
              >
                {isEditing ? 'Editar Dados do Tutor' : 'Cadastrar Novo Tutor'}
              </h3>
              <p className="text-xs text-content-secondary">
                Informações de contato e identificação do cliente.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Fechar formulário"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface-muted text-content-muted transition-colors hover:bg-surface-raised hover:text-content-primary disabled:opacity-50"
          >
            <i className="ph ph-x text-base" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700"
          >
            <i className="ph-fill ph-warning-circle shrink-0 text-base text-rose-500" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="tutor-name" className="text-xs font-semibold text-content-secondary">
              Nome Completo <span className="text-rose-500">*</span>
            </label>
            <input
              id="tutor-name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: João da Silva"
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="tutor-phone" className="text-xs font-semibold text-content-secondary">
              Telefone / WhatsApp <span className="text-rose-500">*</span>
            </label>
            <input
              id="tutor-phone"
              type="tel"
              required
              maxLength={15}
              value={phone}
              onChange={(e) => setPhone(formatPhoneBR(e.target.value))}
              placeholder="(11) 99999-9999"
              className={`${fieldClass} tabular-nums`}
            />
          </div>

          <div>
            <label htmlFor="tutor-email" className="text-xs font-semibold text-content-secondary">
              E-mail <span className="font-normal text-content-muted">(opcional)</span>
            </label>
            <input
              id="tutor-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tutor@email.com"
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="tutor-cpf" className="text-xs font-semibold text-content-secondary">
              CPF <span className="font-normal text-content-muted">(opcional)</span>
            </label>
            <input
              id="tutor-cpf"
              type="text"
              inputMode="numeric"
              maxLength={14}
              value={cpf}
              onChange={(e) => setCpf(formatCpfBR(e.target.value))}
              placeholder="000.000.000-00"
              className={`${fieldClass} tabular-nums`}
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="cursor-pointer rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-bold text-content-secondary transition-colors hover:bg-surface-raised disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="vc-tactile inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-bold text-white shadow-brand transition-colors hover:bg-brand-hover disabled:cursor-wait disabled:opacity-60"
            >
              {submitting && <i className="ph ph-spinner animate-spin text-sm" aria-hidden="true" />}
              {submitting ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Cadastrar Tutor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
