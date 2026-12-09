'use client';

import React from 'react';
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
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn"
    >
      <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-100 max-h-[90dvh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold text-slate-800">
            {isEditing ? 'Editar Dados do Tutor' : 'Cadastrar Novo Tutor'}
          </h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center cursor-pointer transition-colors"
          >
            <i className="ph ph-x text-base"></i>
          </button>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3 rounded-lg mb-3 flex items-center gap-1.5">
            <i className="ph ph-warning-circle text-base text-rose-500 shrink-0"></i>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-700">Nome Completo:</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: João da Silva"
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 mt-1"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">Telefone / WhatsApp:</label>
            <input
              type="tel"
              required
              maxLength={15}
              value={phone}
              onChange={(e) => setPhone(formatPhoneBR(e.target.value))}
              placeholder="(11) 99999-9999"
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 mt-1"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">E-mail (Opcional):</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tutor@email.com"
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 mt-1"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">CPF (Opcional):</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={14}
              value={cpf}
              onChange={(e) => setCpf(formatCpfBR(e.target.value))}
              placeholder="000.000.000-00"
              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 mt-1"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 text-xs font-medium cursor-pointer hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="bg-emerald-500 hover:bg-emerald-600 text-white font-medium text-xs px-5 py-2 rounded-lg cursor-pointer disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Cadastrar Tutor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
