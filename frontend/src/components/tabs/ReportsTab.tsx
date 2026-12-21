'use client';

import React, { useMemo, useState } from 'react';
import {
  AppointmentDetailedView,
  AppointmentStatus,
  ClinicService,
  formatCurrencyBRL,
  Veterinario,
} from '@vetcare/shared';
import { downloadFilteredReport } from '../../services/subscription.service';

interface ReportsTabProps {
  appointments?: AppointmentDetailedView[];
  services?: ClinicService[];
  veterinarios?: Veterinario[];
  canExportReports?: boolean;
  onGoToPlans?: () => void;
}

const ALL_COLUMNS = [
  { key: 'dataHora', label: 'Data/Hora' },
  { key: 'pet', label: 'Pet' },
  { key: 'tutor', label: 'Tutor' },
  { key: 'veterinario', label: 'Veterinário' },
  { key: 'servico', label: 'Serviço' },
  { key: 'status', label: 'Situação' },
  { key: 'valor', label: 'Valor' },
  { key: 'observacoes', label: 'Observações' },
];

export const ReportsTab: React.FC<ReportsTabProps> = ({
  appointments = [],
  services = [],
  veterinarios = [],
  canExportReports = false,
  onGoToPlans,
}) => {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [veterinarian, setVeterinarian] = useState('TODOS');
  const [serviceId, setServiceId] = useState('TODOS');
  const [status, setStatus] = useState<AppointmentStatus | 'TODOS'>('TODOS');
  const [selectedColumns, setSelectedColumns] = useState<string[]>(
    ALL_COLUMNS.map((c) => c.key),
  );
  const [downloading, setDownloading] = useState<'xml' | 'csv' | 'xlsx' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const monthlySummary = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();

    let total = 0;
    let completed = 0;
    let pending = 0;
    let noShow = 0;
    let cancelled = 0;
    let revenue = 0;

    for (const appt of appointments) {
      const ms = new Date(appt.startTime).getTime();
      if (ms < monthStart || ms >= monthEnd) continue;
      total += 1;
      if (appt.status === 'CONCLUIDO') {
        completed += 1;
        revenue += Number(appt.servicePrice || 0);
      } else if (appt.status === 'NAO_COMPARECEU') {
        noShow += 1;
      } else if (appt.status === 'CANCELADO') {
        cancelled += 1;
      } else {
        pending += 1;
      }
    }
    const resolvedOutcomes = completed + noShow;
    const noShowRatePct = resolvedOutcomes > 0 ? Math.round((noShow / resolvedOutcomes) * 100) : 0;
    return { total, completed, pending, noShow, noShowRatePct, cancelled, revenue };
  }, [appointments]);

  const toggleColumn = (key: string) => {
    setSelectedColumns((prev) =>
      prev.includes(key)
        ? prev.length > 1
          ? prev.filter((c) => c !== key)
          : prev
        : [...prev, key],
    );
  };

  const handleDownload = async (format: 'xml' | 'csv' | 'xlsx') => {
    setDownloading(format);
    setErrorMsg(null);
    try {
      await downloadFilteredReport(format, {
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        veterinarian,
        serviceId,
        status,
        columns: selectedColumns,
      });
    } catch (err: any) {
      setErrorMsg(err?.message || `Erro ao exportar ${format.toUpperCase()}.`);
    } finally {
      setDownloading(null);
    }
  };

  if (!canExportReports) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 max-w-2xl shadow-sm">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold mb-4">
          <i className="ph ph-sparkle"></i>
          Recurso do Plano Plus e Premium
        </div>
        <h2 className="text-xl font-bold text-slate-800">
          Relatórios em XML & CSV com Filtros Personalizados
        </h2>
        <p className="text-slate-600 text-sm mt-2 leading-relaxed">
          Exporte dados estruturados por período, veterinário, serviço e situação do agendamento,
          personalize colunas para planilhas CSV e acompanhe o resumo mensal completo da clínica.
        </p>
        <ul className="mt-4 space-y-2 text-xs sm:text-sm text-slate-600">
          <li className="flex items-center gap-2">
            <i className="ph ph-check-circle text-emerald-500 text-base"></i>
            Exportação XML estruturada e CSV compatível com Excel
          </li>
          <li className="flex items-center gap-2">
            <i className="ph ph-check-circle text-emerald-500 text-base"></i>
            Filtros por período, veterinário, serviço e status
          </li>
          <li className="flex items-center gap-2">
            <i className="ph ph-check-circle text-emerald-500 text-base"></i>
            Resumo mensal de atendimentos e faturamento realizado
          </li>
        </ul>
        {onGoToPlans && (
          <button
            type="button"
            onClick={onGoToPlans}
            className="mt-6 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <i className="ph ph-arrow-up-right text-base"></i>
            Conhecer Plano Plus
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-4xl">
      {/* Resumo Mensal de Atividades */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm">
        <h2 className="text-sm sm:text-base font-bold text-slate-800 flex items-center gap-2 mb-3">
          <i className="ph ph-chart-bar text-emerald-600 text-lg"></i>
          Resumo de Atividades do Mês
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Total no Mês</span>
            <p className="text-lg font-bold text-slate-800 mt-0.5">{monthlySummary.total}</p>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-100">
            <span className="text-[11px] font-semibold text-emerald-700 uppercase">Realizados</span>
            <p className="text-lg font-bold text-emerald-800 mt-0.5">{monthlySummary.completed}</p>
          </div>
          <div className="p-3 rounded-lg bg-sky-50/60 border border-sky-100">
            <span className="text-[11px] font-semibold text-sky-700 uppercase">Pendentes</span>
            <p className="text-lg font-bold text-sky-800 mt-0.5">{monthlySummary.pending}</p>
          </div>
          <div
            className={`p-3 rounded-lg border ${
              monthlySummary.noShowRatePct >= 15
                ? 'bg-amber-50/70 border-amber-200'
                : 'bg-purple-50/60 border-purple-100'
            }`}
          >
            <span
              className={`text-[11px] font-semibold uppercase ${
                monthlySummary.noShowRatePct >= 15 ? 'text-amber-800' : 'text-purple-700'
              }`}
            >
              Faltas (No-show)
            </span>
            <p
              className={`text-lg font-bold mt-0.5 ${
                monthlySummary.noShowRatePct >= 15 ? 'text-amber-900' : 'text-purple-800'
              }`}
            >
              {monthlySummary.noShow}
              <span className="text-xs font-semibold ml-1.5 opacity-80">
                ({monthlySummary.noShowRatePct}%)
              </span>
            </p>
          </div>
          <div className="p-3 rounded-lg bg-rose-50/60 border border-rose-100">
            <span className="text-[11px] font-semibold text-rose-700 uppercase">Cancelados</span>
            <p className="text-lg font-bold text-rose-800 mt-0.5">{monthlySummary.cancelled}</p>
          </div>
          <div className="p-3 rounded-lg bg-indigo-50/60 border border-indigo-100 col-span-2 sm:col-span-1">
            <span className="text-[11px] font-semibold text-indigo-700 uppercase">Realizado</span>
            <p className="text-lg font-bold text-indigo-800 mt-0.5">
              {formatCurrencyBRL(monthlySummary.revenue)}
            </p>
          </div>
        </div>
      </div>

      {/* Filtros e Exportação */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-sm">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <i className="ph ph-file-xml text-xl"></i>
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-800">
              Exportação Personalizada (XML, Excel & CSV)
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
              Filtre os agendamentos desejados e gere relatórios sob demanda sem ocupar espaço adicional.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Data inicial</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Data final</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Veterinário</label>
            <select
              value={veterinarian}
              onChange={(e) => setVeterinarian(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="TODOS">Todos</option>
              {veterinarios.map((v) => (
                <option key={v.id} value={v.nome}>
                  {v.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Serviço</label>
            <select
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="TODOS">Todos</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Situação</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AppointmentStatus | 'TODOS')}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="TODOS">Todas</option>
              <option value="AGENDADO">Agendado</option>
              <option value="CONFIRMADO">Confirmado</option>
              <option value="EM_ATENDIMENTO">No Consultório</option>
              <option value="CONCLUIDO">Concluído</option>
              <option value="NAO_COMPARECEU">Não Compareceu</option>
              <option value="CANCELADO">Cancelado</option>
            </select>
          </div>
        </div>

        {/* Colunas CSV */}
        <div className="mb-5">
          <p className="text-xs font-semibold text-slate-700 mb-2">
            Colunas exibidas na exportação CSV:
          </p>
          <div className="flex flex-wrap gap-2">
            {ALL_COLUMNS.map((col) => {
              const checked = selectedColumns.includes(col.key);
              return (
                <label
                  key={col.key}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs cursor-pointer transition-colors ${
                    checked
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-medium'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleColumn(col.key)}
                    className="accent-emerald-600"
                  />
                  {col.label}
                </label>
              );
            })}
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={downloading !== null}
            onClick={() => handleDownload('xml')}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <i className="ph ph-file-xml text-lg"></i>
            {downloading === 'xml' ? 'Gerando XML...' : 'Baixar Relatório XML'}
          </button>

          <button
            type="button"
            disabled={downloading !== null}
            onClick={() => handleDownload('xlsx')}
            className="bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <i className="ph ph-file-xls text-lg"></i>
            {downloading === 'xlsx' ? 'Gerando Excel...' : 'Baixar Planilha Excel (.xlsx)'}
          </button>

          <button
            type="button"
            disabled={downloading !== null}
            onClick={() => handleDownload('csv')}
            className="bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
          >
            <i className="ph ph-file-csv text-lg"></i>
            {downloading === 'csv' ? 'Gerando CSV...' : 'CSV'}
          </button>
        </div>
      </div>
    </div>
  );
};
