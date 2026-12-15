'use client';

import React, { useMemo, useState } from 'react';
import { AuditLogEntry, ClinicPlan, formatDateTimeBR } from '@vetcare/shared';

interface AuditTabProps {
  logs: AuditLogEntry[];
  plan?: ClinicPlan;
  onGoToPlans?: () => void;
}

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
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col max-h-[calc(100dvh-165px)]">
      <div className="px-4 py-3 bg-slate-50/70 border-b border-slate-100 shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-bold text-slate-700 text-sm">
            {isDetailed
              ? `Histórico Detalhado de Alterações (${filteredLogs.length} registros)`
              : plan === 'BASIC'
                ? `Histórico Ampliado (${filteredLogs.length} de ${logs.length} registros)`
                : `Histórico Básico (${filteredLogs.length} de ${logs.length} registros)`}
          </h3>
          <p className="text-xs text-slate-500">
            Registro imutável de criação, atualização, cancelamento e alterações de agenda.
          </p>
        </div>

        {isDetailed ? (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700"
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
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700"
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
              className="text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
            >
              Filtros e histórico completo no Plus+
            </button>
          )
        )}
      </div>

      {filteredLogs.length === 0 ? (
        <div className="p-8 text-center text-slate-400 text-xs">
          Nenhum log registrado até o momento.
        </div>
      ) : (
        <div className="overflow-y-auto divide-y divide-slate-100">
          {filteredLogs.map((log) => (
            <div
              key={log.id}
              className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm hover:bg-slate-50/40 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    log.action === 'CREATE' || log.action === 'REGISTER'
                      ? 'bg-emerald-500'
                      : log.action === 'CANCEL' || log.action === 'DELETE' || log.action === 'ACCOUNT_DELETE'
                      ? 'bg-rose-500'
                      : log.action === 'LOGIN' || log.action === 'LOGOUT'
                      ? 'bg-sky-500'
                      : 'bg-amber-500'
                  }`}
                ></span>
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800 truncate">{log.details}</p>
                  <p className="text-xs text-slate-400">
                    Responsável: <strong className="text-slate-600">{log.user}</strong> &bull;{' '}
                    Ação: <span className="font-medium text-slate-600">{log.action}</span> &bull;{' '}
                    Alvo: {log.targetType}
                  </p>
                </div>
              </div>
              <span className="text-xs text-slate-400 whitespace-nowrap ml-4 shrink-0">
                {formatDateTimeBR(log.timestamp)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
