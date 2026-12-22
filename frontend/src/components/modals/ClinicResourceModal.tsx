'use client';

import React, { useEffect, useState } from 'react';
import type { ClinicResourceStatus, ClinicRoomResource } from '@vetcare/shared';
import { useModalPresence } from '../../hooks/useModalPresence';

type ClinicResourceFormData = Omit<ClinicRoomResource, 'id' | 'createdAt' | 'updatedAt'>;

interface ClinicResourceModalProps {
  isOpen: boolean;
  editingResource?: ClinicRoomResource | null;
  onClose: () => void;
  onSave: (data: ClinicResourceFormData, id?: string) => Promise<unknown>;
}

export const ClinicResourceModal: React.FC<ClinicResourceModalProps> = ({
  isOpen,
  editingResource = null,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [officeName, setOfficeName] = useState('');
  const [description, setDescription] = useState('');
  const [capacity, setCapacity] = useState('');
  const [status, setStatus] = useState<ClinicResourceStatus>('DISPONIVEL');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setName(editingResource?.name ?? '');
    setOfficeName(editingResource?.officeName ?? '');
    setDescription(editingResource?.description ?? '');
    setCapacity(
      editingResource?.capacity !== undefined && editingResource?.capacity !== null
        ? String(editingResource.capacity)
        : '',
    );
    setStatus(editingResource?.status ?? 'DISPONIVEL');
    setNotes(editingResource?.notes ?? '');
  }, [isOpen, editingResource]);

  const { shouldRender, backdropAnimationClass, panelAnimationClass } = useModalPresence(isOpen);

  if (!shouldRender) return null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Informe o nome do consultório ou sala.');
      return;
    }

    const parsedCapacity = capacity === '' ? undefined : Number(capacity);
    if (
      parsedCapacity !== undefined &&
      (!Number.isInteger(parsedCapacity) || parsedCapacity < 0)
    ) {
      setError('Informe uma capacidade válida (número inteiro >= 0).');
      return;
    }

    setSubmitting(true);
    try {
      await onSave(
        {
          name: name.trim(),
          type: 'SALA',
          officeName: officeName.trim() || undefined,
          description: description.trim() || undefined,
          capacity: parsedCapacity,
          availableQuantity: 1,
          status,
          notes: notes.trim() || undefined,
        },
        editingResource?.id,
      );
      onClose();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Não foi possível salvar o consultório ou sala.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClass =
    'mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-500/20';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="clinic-resource-modal-title"
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm ${backdropAnimationClass}`}
    >
      <div
        className={`my-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-100 bg-white p-5 sm:p-6 shadow-2xl ${panelAnimationClass}`}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="clinic-resource-modal-title" className="text-lg font-bold text-slate-800">
              {editingResource ? 'Editar Consultório / Sala' : 'Novo Consultório / Sala'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Cadastre os consultórios e salas da clínica para vincular aos agendamentos.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Fechar formulário"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 disabled:opacity-50"
          >
            <i className="ph ph-x" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
          >
            <i className="ph ph-warning-circle mt-0.5 text-base" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="resource-name" className="text-xs font-semibold text-slate-700">
              Nome <span className="text-rose-500">*</span>
            </label>
            <input
              id="resource-name"
              autoFocus
              type="text"
              required
              maxLength={150}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Sala de Consulta 1, Sala de Cirurgia..."
              className={fieldClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="resource-office" className="text-xs font-semibold text-slate-700">
                Consultório / Setor
              </label>
              <input
                id="resource-office"
                type="text"
                maxLength={150}
                value={officeName}
                onChange={(e) => setOfficeName(e.target.value)}
                placeholder="Ex.: Consultório Principal, Bloco Cirúrgico..."
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="resource-status" className="text-xs font-semibold text-slate-700">
                Status <span className="text-rose-500">*</span>
              </label>
              <select
                id="resource-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ClinicResourceStatus)}
                className={fieldClass}
              >
                <option value="DISPONIVEL">Disponível</option>
                <option value="INDISPONIVEL">Indisponível</option>
                <option value="EM_MANUTENCAO">Em manutenção</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="resource-description" className="text-xs font-semibold text-slate-700">
              Descrição
            </label>
            <textarea
              id="resource-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Breve descrição do consultório ou sala..."
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="resource-capacity" className="text-xs font-semibold text-slate-700">
              Capacidade (pessoas)
            </label>
            <input
              id="resource-capacity"
              type="number"
              min={0}
              step={1}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder="Ex.: 4"
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="resource-notes" className="text-xs font-semibold text-slate-700">
              Observações
            </label>
            <textarea
              id="resource-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Informações adicionais, manutenção, restrições..."
              className={fieldClass}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-w-36 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-emerald-500/20 transition-colors hover:bg-emerald-600 disabled:cursor-wait disabled:opacity-60"
            >
              {submitting && <i className="ph ph-spinner animate-spin" aria-hidden="true" />}
              {submitting
                ? 'Salvando...'
                : editingResource
                  ? 'Salvar alterações'
                  : 'Cadastrar sala'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
