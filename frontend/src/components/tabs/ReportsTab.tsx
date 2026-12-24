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

const FIELD_CLASS =
  'w-full rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs font-semibold text-content-primary transition-colors hover:border-line-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25';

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
      <div className="max-w-3xl rounded-3xl bg-gradient-to-br from-[#0F7A49] to-[#0B5031] p-7 text-white shadow-card-hover sm:p-10">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-bold text-brand-100">
          <i className="ph ph-sparkle" aria-hidden="true"></i>
          Recurso do Plano Plus e Premium
        </span>
        <h2 className="mt-4 font-display text-2xl font-extrabold leading-tight sm:text-3xl">
          Relatórios em XML, Excel & CSV com filtros personalizados
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-emerald-100">
          Exporte dados estruturados por período, veterinário, serviço e situação do agendamento,
          personalize colunas para planilhas e acompanhe o resumo mensal completo da clínica.
        </p>
        <ul className="mt-5 space-y-2 text-xs text-white/90 sm:text-sm">
          <li className="flex items-center gap-2">
            <i className="ph ph-check-circle text-base text-brand-200" aria-hidden="true"></i>
            Exportação XML, Excel (.xlsx) e CSV compatível com planilhas
          </li>
          <li className="flex items-center gap-2">
            <i className="ph ph-check-circle text-base text-brand-200" aria-hidden="true"></i>
            Filtros por período, veterinário, serviço e status
          </li>
          <li className="flex items-center gap-2">
            <i className="ph ph-check-circle text-base text-brand-200" aria-hidden="true"></i>
            Resumo mensal de atendimentos e faturamento realizado
          </li>
        </ul>
        {onGoToPlans && (
          <button
            type="button"
            onClick={onGoToPlans}
            className="vc-tactile mt-7 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#0C643C] transition hover:bg-emerald-50"
          >
            <i className="ph ph-arrow-up-right text-base" aria-hidden="true"></i>
            Conhecer Plano Plus
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-5xl space-y-5">
      {/* Resumo Mensal de Atividades */}
      <section className="rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-7">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
            <i className="ph ph-chart-bar text-xl" aria-hidden="true"></i>
          </span>
          <div>
            <h2 className="font-display text-lg font-extrabold tracking-tight text-content-strong sm:text-xl">
              Resumo de Atividades do Mês
            </h2>
            <p className="text-xs text-content-secondary">
              Indicadores consolidados dos atendimentos registrados no mês atual.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-line bg-surface-muted p-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-content-muted">
              Total no Mês
            </span>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-content-strong">
              {monthlySummary.total}
            </p>
          </div>
          <div className="rounded-2xl border border-brand-border bg-brand-subtle p-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-text">
              Realizados
            </span>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-brand-text">
              {monthlySummary.completed}
            </p>
          </div>
          <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
              Pendentes
            </span>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-sky-800">
              {monthlySummary.pending}
            </p>
          </div>
          <div
            className={`rounded-2xl border p-4 ${
              monthlySummary.noShowRatePct >= 15
                ? 'border-amber-200 bg-amber-50'
                : 'border-purple-200 bg-purple-50'
            }`}
          >
            <span
              className={`text-[11px] font-bold uppercase tracking-wider ${
                monthlySummary.noShowRatePct >= 15 ? 'text-amber-800' : 'text-purple-700'
              }`}
            >
              Faltas
            </span>
            <p
              className={`mt-1 font-display text-2xl font-extrabold tabular-nums ${
                monthlySummary.noShowRatePct >= 15 ? 'text-amber-900' : 'text-purple-800'
              }`}
            >
              {monthlySummary.noShow}
              <span className="ml-1 text-xs font-bold opacity-80">
                ({monthlySummary.noShowRatePct}%)
              </span>
            </p>
          </div>
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
              Cancelados
            </span>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-rose-800">
              {monthlySummary.cancelled}
            </p>
          </div>
          <div className="col-span-2 rounded-2xl border border-brand-border bg-brand-subtle/60 p-4 sm:col-span-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-text">
              Realizado
            </span>
            <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-content-strong">
              {formatCurrencyBRL(monthlySummary.revenue)}
            </p>
          </div>
        </div>
      </section>

      {/* Filtros e Exportação */}
      <section className="rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-7">
        <div className="mb-5 flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
            <i className="ph ph-file-xml text-xl" aria-hidden="true"></i>
          </div>
          <div>
            <h2 className="font-display text-lg font-extrabold tracking-tight text-content-strong sm:text-xl">
              Exportação Personalizada (XML, Excel & CSV)
            </h2>
            <p className="mt-0.5 text-xs text-content-secondary sm:text-sm">
              Filtre os agendamentos desejados e gere relatórios sob demanda sem ocupar espaço adicional.
            </p>
          </div>
        </div>

        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-content-secondary">
              Data inicial
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={FIELD_CLASS}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-content-secondary">
              Data final
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={FIELD_CLASS}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-content-secondary">
              Veterinário
            </label>
            <select
              value={veterinarian}
              onChange={(e) => setVeterinarian(e.target.value)}
              className={FIELD_CLASS}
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
            <label className="mb-1.5 block text-xs font-semibold text-content-secondary">
              Serviço
            </label>
            <select
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
              className={FIELD_CLASS}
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
            <label className="mb-1.5 block text-xs font-semibold text-content-secondary">
              Situação
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AppointmentStatus | 'TODOS')}
              className={FIELD_CLASS}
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
        <div className="mb-6">
          <p className="mb-2 text-xs font-bold text-content-primary">
            Colunas exibidas na exportação CSV:
          </p>
          <div className="flex flex-wrap gap-2">
            {ALL_COLUMNS.map((col) => {
              const checked = selectedColumns.includes(col.key);
              return (
                <label
                  key={col.key}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    checked
                      ? 'border-brand-border bg-brand-subtle text-brand-text'
                      : 'border-line bg-surface-muted text-content-secondary hover:border-line-strong'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleColumn(col.key)}
                    className="h-3.5 w-3.5 accent-[#0f7a49]"
                  />
                  {col.label}
                </label>
              );
            })}
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={downloading !== null}
            onClick={() => handleDownload('xml')}
            className="vc-tactile flex cursor-pointer items-center gap-2 rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-bold text-white shadow-brand transition hover:bg-brand-hover disabled:opacity-50 sm:text-sm"
          >
            <i className="ph ph-file-xml text-lg" aria-hidden="true"></i>
            {downloading === 'xml' ? 'Gerando XML...' : 'Baixar Relatório XML'}
          </button>

          <button
            type="button"
            disabled={downloading !== null}
            onClick={() => handleDownload('xlsx')}
            className="vc-tactile flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface-inverse px-5 py-2.5 text-xs font-bold text-content-inverse shadow-card transition hover:opacity-90 disabled:opacity-50 sm:text-sm"
          >
            <i className="ph ph-file-xls text-lg" aria-hidden="true"></i>
            {downloading === 'xlsx' ? 'Gerando Excel...' : 'Baixar Planilha Excel (.xlsx)'}
          </button>

          <button
            type="button"
            disabled={downloading !== null}
            onClick={() => handleDownload('csv')}
            className="vc-tactile flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface-raised px-5 py-2.5 text-xs font-bold text-content-primary transition hover:bg-surface disabled:opacity-50 sm:text-sm"
          >
            <i className="ph ph-file-csv text-lg" aria-hidden="true"></i>
            {downloading === 'csv' ? 'Gerando CSV...' : 'Baixar CSV'}
          </button>
        </div>
      </section>
    </div>
  );
};
