'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Veterinario } from '@vetcare/shared';
import { formatPhoneBR, onlyDigits } from '../../utils/masks';
import { useModalPresence } from '../../hooks/useModalPresence';
import { VET_SPECIALTY_SUGGESTIONS } from '../../data/petSpeciesCatalog';

type VeterinarioFormData = Omit<Veterinario, 'id' | 'criadoEm'>;

const CUSTOM_SPECIALTY_OPTION = '__CUSTOM_SPECIALTY__';

function formatCrmv(value: string): string {
  const compact = value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .replace(/^CRMV/, '');
  const state = compact.replace(/[^A-Z]/g, '').slice(0, 2);
  const number = compact.replace(/[^0-9]/g, '').slice(0, 5);

  if (!state) return compact.length ? `CRMV-${compact.slice(0, 2)}`.slice(0, 6) : '';
  return `CRMV-${state}${state.length === 2 ? `-${number}` : ''}`.slice(0, 13);
}

interface VeterinarioModalProps {
  isOpen: boolean;
  editingVeterinario?: Veterinario | null;
  onClose: () => void;
  onSave: (data: VeterinarioFormData, id?: string) => Promise<unknown>;
}

export const VeterinarioModal: React.FC<VeterinarioModalProps> = ({
  isOpen,
  editingVeterinario = null,
  onClose,
  onSave,
}) => {
  const [nome, setNome] = useState('');
  const [crmv, setCrmv] = useState('');
  const [especialidade, setEspecialidade] = useState('');
  const [isCustomSpecialty, setIsCustomSpecialty] = useState(false);
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matchedSpecialty = useMemo(
    () =>
      VET_SPECIALTY_SUGGESTIONS.find(
        (item) => item.toLowerCase() === especialidade.trim().toLowerCase(),
      ),
    [especialidade],
  );

  const specialtySelectValue =
    isCustomSpecialty || (especialidade.trim() !== '' && !matchedSpecialty)
      ? CUSTOM_SPECIALTY_OPTION
      : matchedSpecialty || '';

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setNome(editingVeterinario?.nome ?? '');
    setCrmv(editingVeterinario?.crmv ? formatCrmv(editingVeterinario.crmv) : '');
    const initialSpecialty = editingVeterinario?.especialidade?.trim() ?? '';
    setEspecialidade(initialSpecialty);
    setIsCustomSpecialty(
      initialSpecialty !== '' &&
        !VET_SPECIALTY_SUGGESTIONS.some(
          (item) => item.toLowerCase() === initialSpecialty.toLowerCase(),
        ),
    );
    setTelefone(editingVeterinario?.telefone ? formatPhoneBR(editingVeterinario.telefone) : '');
    setEmail(editingVeterinario?.email ?? '');
  }, [isOpen, editingVeterinario]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, onClose]);

  const { shouldRender, backdropAnimationClass, panelAnimationClass } = useModalPresence(isOpen);

  if (!shouldRender) return null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const phoneDigits = onlyDigits(telefone);
    if (telefone.trim() && phoneDigits.length !== 10 && phoneDigits.length !== 11) {
      setError('Informe um telefone com DDD e 10 ou 11 dígitos.');
      return;
    }
    if (!/^CRMV-[A-Z]{2}-\d{1,5}$/.test(crmv)) {
      setError('Informe o CRMV no formato CRMV-UF-12345.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave(
        {
          nome: nome.trim(),
          crmv: crmv.trim().toUpperCase(),
          especialidade: especialidade.trim() || undefined,
          telefone: telefone.trim(),
          email: email.trim().toLowerCase(),
        },
        editingVeterinario?.id,
      );
      onClose();
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : 'Não foi possível salvar o veterinário.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClass =
    'mt-1 w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-content-primary placeholder:text-content-muted transition-colors hover:border-line-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="veterinario-modal-title"
      className={`fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm ${backdropAnimationClass}`}
    >
      <div
        className={`my-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-line bg-surface p-6 shadow-modal sm:p-7 ${panelAnimationClass}`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text border border-brand-border/60">
              <i className="ph-fill ph-user-circle-plus text-xl" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="veterinario-modal-title"
                className="font-display text-lg font-extrabold tracking-tight text-content-strong"
              >
                {editingVeterinario ? 'Editar veterinário' : 'Cadastrar veterinário'}
              </h2>
              <p className="mt-0.5 text-xs text-content-secondary">
                Preencha os dados profissionais e de contato.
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
            className="mb-4 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700"
          >
            <i className="ph-fill ph-warning-circle mt-0.5 shrink-0 text-base text-rose-500" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="vet-name" className="text-xs font-semibold text-content-secondary">
              Nome completo <span className="text-rose-500">*</span>
            </label>
            <input
              id="vet-name"
              autoFocus
              type="text"
              required
              maxLength={150}
              value={nome}
              onChange={(event) => setNome(event.target.value)}
              placeholder="Ex.: Dra. Ana Souza"
              className={fieldClass}
            />
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="vet-crmv" className="text-xs font-semibold text-content-secondary">
                CRMV <span className="text-rose-500">*</span>
              </label>
              <input
                id="vet-crmv"
                type="text"
                required
                maxLength={13}
                value={crmv}
                onChange={(event) => setCrmv(formatCrmv(event.target.value))}
                placeholder="CRMV-SP-12345"
                className={`${fieldClass} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="vet-phone" className="text-xs font-semibold text-content-secondary">
                Telefone
              </label>
              <input
                id="vet-phone"
                type="tel"
                inputMode="tel"
                maxLength={15}
                value={telefone}
                onChange={(event) => setTelefone(formatPhoneBR(event.target.value))}
                placeholder="(11) 99999-9999"
                className={`${fieldClass} tabular-nums`}
              />
            </div>
          </div>
          <div>
            <label htmlFor="vet-specialty" className="text-xs font-semibold text-content-secondary">
              Especialidade
            </label>
            <select
              id="vet-specialty"
              value={specialtySelectValue}
              onChange={(event) => {
                const value = event.target.value;
                if (value === CUSTOM_SPECIALTY_OPTION) {
                  setIsCustomSpecialty(true);
                  setEspecialidade('');
                } else {
                  setIsCustomSpecialty(false);
                  setEspecialidade(value);
                }
              }}
              className={fieldClass}
            >
              <option value="">Selecione uma especialidade...</option>
              {VET_SPECIALTY_SUGGESTIONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
              <option value={CUSTOM_SPECIALTY_OPTION}>Outra (digitar manualmente)...</option>
            </select>
            {specialtySelectValue === CUSTOM_SPECIALTY_OPTION && (
              <input
                type="text"
                maxLength={100}
                value={especialidade}
                onChange={(event) => setEspecialidade(event.target.value)}
                placeholder="Digite a especialidade manualmente..."
                autoFocus
                className={`${fieldClass} mt-2`}
              />
            )}
          </div>
          <div>
            <label htmlFor="vet-email" className="text-xs font-semibold text-content-secondary">
              E-mail profissional <span className="text-rose-500">*</span>
            </label>
            <input
              id="vet-email"
              type="email"
              required
              maxLength={150}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="profissional@clinica.com.br"
              className={fieldClass}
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
              className="vc-tactile inline-flex min-w-40 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-bold text-white shadow-brand transition-colors hover:bg-brand-hover disabled:cursor-wait disabled:opacity-60"
            >
              {submitting && <i className="ph ph-spinner animate-spin text-sm" aria-hidden="true" />}
              {submitting
                ? 'Salvando...'
                : editingVeterinario
                  ? 'Salvar alterações'
                  : 'Cadastrar veterinário'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
