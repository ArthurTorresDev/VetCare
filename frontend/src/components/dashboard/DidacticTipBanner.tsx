'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context';

const DISMISSED_KEY = 'vetcare.dashboard.quick-tip.dismissed';

export const DidacticTipBanner: React.FC = () => {
  const { user } = useAuth();
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    setIsDismissed(Boolean(user && sessionStorage.getItem(`${DISMISSED_KEY}.${user.id}`) === 'true'));
  }, [user?.id]);

  if (isDismissed) return null;

  return (
    <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 border border-emerald-200/70 rounded-xl p-4 mb-6 shadow-sm flex items-start justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm shadow-emerald-500/30">
          <i className="ph-fill ph-lightbulb text-lg"></i>
        </div>
        <div>
          <h4 className="text-sm font-bold text-slate-800">
            Dica rápida para a Recepção & Atendimento
          </h4>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            • <strong>Agendamento Rápido:</strong> Clique em qualquer horário vazio na visualização{' '}
            <span className="font-semibold text-emerald-700">Grade</span> para abrir o formulário
            com o dia e hora já preenchidos.
            <br />• <strong>Remarcação por Arraste:</strong> Arraste um agendamento na{' '}
            <span className="font-semibold text-emerald-700">Grade</span> para outro dia ou horário
            para remarcar com confirmação.
            <br />• <strong>Proteção de Conflito:</strong> O sistema detecta sobreposição de horários
            e avisa antes de salvar para evitar atendimentos duplicados.
          </p>
        </div>
      </div>

      <button
        onClick={() => {
          if (user) sessionStorage.setItem(`${DISMISSED_KEY}.${user.id}`, 'true');
          setIsDismissed(true);
        }}
        className="text-slate-500 hover:text-slate-700 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-white transition-colors text-xs font-semibold cursor-pointer shrink-0"
        title="Dispensar dica"
        aria-label="Dispensar dica"
      >
        <span className="flex items-center gap-1">
          <i className="ph ph-check text-xs"></i>
          Entendido
        </span>
      </button>
    </div>
  );
};
