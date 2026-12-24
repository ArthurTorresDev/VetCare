'use client';

import React, { useEffect, useState } from 'react';
import { ClinicService, ServiceCategory } from '@vetcare/shared';
import { useModalPresence } from '../../hooks/useModalPresence';

interface ServiceModalProps {
  isOpen: boolean;
  editingService?: ClinicService | null;
  onClose: () => void;
  onSave: (serviceData: Partial<ClinicService>, editingId?: string) => Promise<any>;
}

export const ServiceModal: React.FC<ServiceModalProps> = ({
  isOpen,
  editingService = null,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('CONSULTA');
  const [durationMinutes, setDurationMinutes] = useState<string>('');
  const [price, setPrice] = useState(150);
  const [description, setDescription] = useState('');
  const [requiredProfessional, setRequiredProfessional] = useState('');
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingService) {
      setName(editingService.name || '');
      setCategory(editingService.category || 'CONSULTA');
      setDurationMinutes(
        editingService.durationMinutes !== undefined && editingService.durationMinutes !== null
          ? String(editingService.durationMinutes)
          : '',
      );
      setPrice(editingService.price ?? 0);
      setDescription(editingService.description || '');
      setRequiredProfessional(editingService.requiredProfessional || '');
      setInstructions(editingService.instructions || '');
    } else {
      setName('');
      setCategory('CONSULTA');
      setDurationMinutes('');
      setPrice(150);
      setDescription('');
      setRequiredProfessional('');
      setInstructions('');
    }
  }, [isOpen, editingService]);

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

  const isEditing = Boolean(editingService);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onSave(
        {
          name,
          category,
          durationMinutes: durationMinutes.trim() === '' ? 0 : Number(durationMinutes),
          price: Number(price),
          description,
          requiredProfessional,
          instructions,
          isActive: editingService ? editingService.isActive : true,
        },
        editingService?.id,
      );
      onClose();
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar serviço');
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
      aria-labelledby="service-modal-title"
      className={`fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm ${backdropAnimationClass}`}
    >
      <div
        className={`my-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-line bg-surface p-6 shadow-modal sm:p-7 ${panelAnimationClass}`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text border border-brand-border/60">
              <i className="ph-fill ph-stethoscope text-xl" aria-hidden="true" />
            </div>
            <div>
              <h3
                id="service-modal-title"
                className="font-display text-lg font-extrabold tracking-tight text-content-strong"
              >
                {isEditing ? 'Editar Serviço Clínico' : 'Novo Serviço Clínico'}
              </h3>
              <p className="text-xs text-content-secondary">
                Gerencie catálogo, duração padrão e recursos da VetCare.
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="service-name" className="text-xs font-semibold text-content-secondary">
              Nome do Serviço <span className="text-rose-500">*</span>
            </label>
            <input
              id="service-name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Consulta Oftalmológica, Limpeza de Tártaro..."
              className={fieldClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="service-category" className="text-xs font-semibold text-content-secondary">
                Categoria
              </label>
              <select
                id="service-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                className={fieldClass}
              >
                <option value="CONSULTA">Consulta</option>
                <option value="VACINA">Vacinação</option>
                <option value="CIRURGIA">Cirurgia</option>
                <option value="CHECKUP">Checkup</option>
                <option value="RETORNO">Retorno</option>
                <option value="EMERGENCIA">Emergência</option>
              </select>
            </div>

            <div>
              <label htmlFor="service-duration" className="text-xs font-semibold text-content-secondary">
                Duração (min)
              </label>
              <input
                id="service-duration"
                type="number"
                step="5"
                min="0"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                placeholder="Opcional (0)"
                className={`${fieldClass} tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="service-price" className="text-xs font-semibold text-content-secondary">
                Valor (R$) <span className="text-rose-500">*</span>
              </label>
              <input
                id="service-price"
                type="number"
                step="0.01"
                min="0"
                required
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className={`${fieldClass} tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="service-required-professional"
              className="text-xs font-semibold text-content-secondary"
            >
              Profissional Necessário
            </label>
            <input
              id="service-required-professional"
              type="text"
              value={requiredProfessional}
              onChange={(e) => setRequiredProfessional(e.target.value)}
              placeholder="Ex: Clínico Geral, Cirurgião, Anestesista..."
              className={fieldClass}
            />
          </div>

          <div>
            <label
              htmlFor="service-description"
              className="text-xs font-semibold text-content-secondary"
            >
              Descrição
            </label>
            <textarea
              id="service-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explicação do atendimento..."
              className={fieldClass}
            />
          </div>

          <div>
            <label
              htmlFor="service-instructions"
              className="text-xs font-semibold text-content-secondary"
            >
              Instruções para o Tutor / Atendimento
            </label>
            <textarea
              id="service-instructions"
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Orientações prévias, jejum necessário, documentos..."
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
              className="vc-tactile inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-bold text-white shadow-brand transition-colors hover:bg-brand-hover disabled:cursor-wait disabled:opacity-60"
            >
              {submitting && <i className="ph ph-spinner animate-spin text-sm" aria-hidden="true" />}
              {submitting ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Adicionar ao Catálogo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
