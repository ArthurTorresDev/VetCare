'use client';

import React from 'react';
import { AuditLogEntry, formatDateTimeBR } from '@vetcare/shared';

interface AuditTabProps {
  logs: AuditLogEntry[];
}

export const AuditTab: React.FC<AuditTabProps> = ({ logs }) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col max-h-[calc(100dvh-165px)]">
      <div className="px-4 py-3 bg-slate-50/70 border-b border-slate-100 shrink-0">
        <h3 className="font-bold text-slate-700 text-sm">
          Trilha de Auditoria & Segurança ({logs.length} registros)
        </h3>
        <p className="text-xs text-slate-500">
          Registro imutável de todas as ações de criação, atualização, cancelamento e sincronização.
        </p>
      </div>

      {logs.length === 0 ? (
        <div className="p-8 text-center text-slate-400 text-xs">
          Nenhum log registrado até o momento.
        </div>
      ) : (
        <div className="overflow-y-auto divide-y divide-slate-100">
          {logs.map((log) => (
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
