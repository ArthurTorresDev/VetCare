'use client';

import React, { useMemo, useState } from 'react';
import { AuditLogEntry, ClinicPlan, formatDateTimeBR } from '@vetcare/shared';

interface AuditTabProps {
  logs: AuditLogEntry[];
  plan?: ClinicPlan;
  onGoToPlans?: () => void;
}

const SELECT_CLASS =
  'cursor-pointer rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs font-semibold text-content-primary transition-colors hover:border-line-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25';

export const AuditTab: React.FC<AuditTabProps> = ({ logs, plan = 'PLUS', onGoToPlans }) => {
  const [actionFilter, setActionFilter] = useState('TODOS');
  const [targetFilter, setTargetFilter] = useState('TODOS');

  const isDetailed = plan === 'PLUS' || plan === 'PREMIUM';
  const maxVisible = plan === 'FREE' ? 15 : plan === 'BASIC' ? 50 : logs.length;

  const filteredLogs = useMemo(() => {
    let list = logs;
    if (isDetailed) {
      if (actionFilter !== 'TODOS') {
        list = list.filter((l) => l.action === actionFilter);
      }
      if (targetFilter !== 'TODOS') {
        list = list.filter((l) => l.targetType === targetFilter);
      }
    }
    return list.slice(0, maxVisible);
  }, [logs, isDetailed, actionFilter, targetFilter, maxVisible]);

  return (
    <div className="flex max-h-[calc(100dvh-150px)] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <div className="flex shrink-0 flex-col justify-between gap-4 border-b border-line bg-surface px-5 py-4 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
            <i className="ph ph-clock-counter-clockwise text-xl" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-base font-extrabold tracking-tight text-content-strong sm:text-lg">
              {isDetailed
                ? `Histórico Detalhado (${filteredLogs.length} registros)`
                : plan === 'BASIC'
                  ? `Histórico Ampliado (${filteredLogs.length} de ${logs.length})`
                  : `Histórico Básico (${filteredLogs.length} de ${logs.length})`}
            </h3>
            <p className="mt-0.5 text-xs text-content-secondary">
              Registro imutável de criação, atualização, cancelamento e alterações de agenda.
            </p>
          </div>
        </div>

        {isDetailed ? (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="TODOS">Todas as ações</option>
              <option value="CREATE">Criação</option>
              <option value="UPDATE">Atualização</option>
              <option value="CANCEL">Cancelamento</option>
              <option value="DELETE">Exclusão</option>
            </select>
            <select
              value={targetFilter}
              onChange={(e) => setTargetFilter(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="TODOS">Todos os módulos</option>
              <option value="APPOINTMENT">Agendamentos</option>
              <option value="CLIENT">Tutores</option>
              <option value="PET">Pets</option>
              <option value="SERVICE">Serviços</option>
              <option value="VETERINARIO">Veterinários</option>
            </select>
          </div>
        ) : (
          onGoToPlans && (
            <button
              type="button"
              onClick={onGoToPlans}
              className="shrink-0 cursor-pointer rounded-xl border border-brand-border bg-brand-subtle px-3.5 py-2 text-xs font-bold text-brand-text transition-colors hover:bg-brand-100"
            >
              Filtros completos no Plus+
            </button>
          )
        )}
      </div>

      {filteredLogs.length === 0 ? (
        <div className="p-10 text-center text-sm text-content-muted">
          Nenhum log registrado até o momento.
        </div>
      ) : (
        <div className="divide-y divide-line overflow-y-auto">
          {filteredLogs.map((log) => (
            <div
              key={log.id}
              className="flex items-center justify-between gap-3 px-5 py-3 text-sm transition-colors hover:bg-surface-muted sm:px-6"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    log.action === 'CREATE' || log.action === 'REGISTER'
                      ? 'bg-brand'
                      : log.action === 'CANCEL' ||
                          log.action === 'DELETE' ||
                          log.action === 'ACCOUNT_DELETE'
                        ? 'bg-rose-500'
                        : log.action === 'LOGIN' || log.action === 'LOGOUT'
                          ? 'bg-sky-500'
                          : 'bg-amber-500'
                  }`}
                ></span>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-content-strong">{log.details}</p>
                  <p className="text-xs text-content-muted">
                    Responsável: <strong className="text-content-primary">{log.user}</strong> &bull;{' '}
                    Ação: <span className="font-semibold text-content-secondary">{log.action}</span>{' '}
                    &bull; Alvo: {log.targetType}
                  </p>
                </div>
              </div>
              <span className="ml-4 shrink-0 whitespace-nowrap text-xs font-medium text-content-muted tabular-nums">
                {formatDateTimeBR(log.timestamp)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
