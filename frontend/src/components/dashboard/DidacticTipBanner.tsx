'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context';

const DISMISSED_KEY = 'vetcare.dashboard.quick-tip.dismissed';

export const DidacticTipBanner: React.FC = () => {
  const { user } = useAuth();
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    setIsDismissed(
      Boolean(user && sessionStorage.getItem(`${DISMISSED_KEY}.${user.id}`) === 'true'),
    );
  }, [user?.id]);

  if (isDismissed) return null;

  return (
    <div className="flex items-start justify-between gap-4 rounded-2xl border border-brand-border bg-brand-subtle p-4 shadow-card sm:p-5">
      <div className="flex items-start gap-3.5">
        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary text-white shadow-brand">
          <i className="ph-fill ph-lightbulb text-lg" aria-hidden="true"></i>
        </div>
        <div>
          <h4 className="font-display text-sm font-bold text-content-strong">
            Dica rápida para a Recepção & Atendimento
          </h4>
          <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-content-secondary">
            <li>
              <strong className="text-content-strong">Agendamento Rápido:</strong> clique em qualquer
              horário vazio na visualização{' '}
              <span className="font-bold text-brand-text">Grade</span> para abrir o formulário já
              preenchido.
            </li>
            <li>
              <strong className="text-content-strong">Remarcação por Arraste:</strong> arraste um
              atendimento na <span className="font-bold text-brand-text">Grade</span> para outro dia
              ou horário.
            </li>
            <li>
              <strong className="text-content-strong">Proteção de Conflito:</strong> o sistema detecta
              sobreposição e avisa antes de salvar.
            </li>
          </ul>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          if (user) sessionStorage.setItem(`${DISMISSED_KEY}.${user.id}`, 'true');
          setIsDismissed(true);
        }}
        className="vc-tactile shrink-0 cursor-pointer rounded-xl border border-brand-border bg-surface px-3 py-1.5 text-xs font-bold text-brand-text transition-colors hover:bg-surface-raised"
        title="Dispensar dica"
        aria-label="Dispensar dica"
      >
        <span className="flex items-center gap-1">
          <i className="ph ph-check text-xs" aria-hidden="true"></i>
          Entendido
        </span>
      </button>
    </div>
  );
};
