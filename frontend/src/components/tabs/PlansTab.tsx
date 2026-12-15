'use client';

import React, { useState } from 'react';
import type { ClinicPlan, ReminderSettings, SubscriptionSnapshot } from '@vetcare/shared';

interface PlansTabProps {
  subscription: SubscriptionSnapshot | null;
  loading: boolean;
  onChangePlan: (plan: ClinicPlan) => Promise<SubscriptionSnapshot>;
  onSaveReminders: (settings: Partial<ReminderSettings>) => Promise<ReminderSettings>;
  onNotify: (toast: { type: 'success' | 'error' | 'warning' | 'info'; title: string; message: string }) => void;
}

function UsageBar({
  label,
  current,
  limit,
  icon,
}: {
  label: string;
  current: number;
  limit: number | null;
  icon: string;
}) {
  const isUnlimited = limit === null || !Number.isFinite(limit);
  const pct = !isUnlimited && limit > 0 ? Math.min(100, Math.round((current / limit) * 100)) : 0;
  const isExceeded = !isUnlimited && current > limit;
  const isAtLimit = !isUnlimited && current === limit;
  const barColor = isExceeded || isAtLimit
    ? 'bg-rose-500'
    : pct >= 80
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  return (
    <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
          <i className={`ph ${icon} text-slate-500 text-sm`}></i>
          {label}
        </span>
        <span
          className={`text-xs font-bold ${
            isExceeded || isAtLimit ? 'text-rose-600' : 'text-slate-700'
          }`}
        >
          {isUnlimited ? `${current} / Ilimitado` : `${current} / ${limit}`}
        </span>
      </div>
      <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${isUnlimited ? 'bg-emerald-500' : barColor}`}
          style={{ width: isUnlimited ? '100%' : `${pct}%` }}
        />
      </div>
      {isAtLimit && (
        <p className="text-[11px] text-rose-600 font-medium mt-1.5">
          Capacidade máxima atingida neste recurso.
        </p>
      )}
      {isExceeded && (
        <p className="text-[11px] text-amber-700 font-medium mt-1.5">
          Acima do limite atual (dados preservados).
        </p>
      )}
    </div>
  );
}

const PLAN_ORDER: ClinicPlan[] = ['FREE', 'BASIC', 'PLUS', 'PREMIUM'];

export const PlansTab: React.FC<PlansTabProps> = ({
  subscription,
  loading,
  onChangePlan,
  onSaveReminders,
  onNotify,
}) => {
  const [changingPlan, setChangingPlan] = useState<ClinicPlan | null>(null);
  const [savingReminders, setSavingReminders] = useState(false);

  if (loading && !subscription) {
    return (
      <div className="p-8 text-center text-sm text-slate-400">
        Carregando informações do plano e capacidade...
      </div>
    );
  }

  if (!subscription) {
    return (
      <div className="p-6 bg-white rounded-xl border border-slate-200 text-sm text-slate-500">
        Não foi possível carregar os dados da assinatura no momento.
      </div>
    );
  }

  const currentIdx = PLAN_ORDER.indexOf(subscription.plan);
  const canReminders = subscription.features.includes('CLINIC_REMINDERS');
  const canAdvancedReminders = subscription.features.includes('ADVANCED_REMINDERS');

  const handlePlanSwitch = async (targetPlan: ClinicPlan) => {
    if (targetPlan === subscription.plan || changingPlan) return;
    setChangingPlan(targetPlan);
    try {
      const updated = await onChangePlan(targetPlan);
      const isUpgrade = PLAN_ORDER.indexOf(targetPlan) > currentIdx;
      onNotify({
        type: isUpgrade ? 'success' : 'info',
        title: isUpgrade ? 'Upgrade realizado!' : 'Plano atualizado',
        message: isUpgrade
          ? `Sua clínica agora está no plano ${targetPlan}. Todos os novos recursos já foram liberados.`
          : `Plano alterado para ${targetPlan}. Todos os seus dados históricos foram preservados.`,
      });
      if (updated.downgradeLimitations.length > 0) {
        onNotify({
          type: 'warning',
          title: 'Atenção aos limites após downgrade',
          message: updated.downgradeLimitations[0].message,
        });
      }
    } catch (err: any) {
      onNotify({
        type: 'error',
        title: 'Erro ao alterar plano',
        message: err?.message || 'Não foi possível atualizar a assinatura.',
      });
    } finally {
      setChangingPlan(null);
    }
  };

  const handleToggleReminder = async (patch: Partial<ReminderSettings>) => {
    setSavingReminders(true);
    try {
      await onSaveReminders(patch);
      onNotify({
        type: 'success',
        title: 'Lembretes atualizados',
        message: 'Preferências de lembretes da clínica salvas.',
      });
    } catch (err: any) {
      onNotify({
        type: 'error',
        title: 'Recurso indisponível no plano',
        message: err?.message || 'Não foi possível salvar os lembretes.',
      });
    } finally {
      setSavingReminders(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Resumo do Plano Atual + Barras de Uso */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Assinatura Atual
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                Plano {subscription.catalog.find((c) => c.plan === subscription.plan)?.name || subscription.plan}
              </span>
              {subscription.plan === 'PREMIUM' && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
                  <i className="ph ph-crown"></i> Clínica Premium
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold text-slate-800 mt-1">{subscription.clinicName}</h2>
            <p className="text-xs text-slate-500">
              Acompanhe a utilização mensal e a capacidade da sua clínica em tempo real.
            </p>
          </div>
          <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2">
            Limite por tutor: <strong className="text-slate-800">{subscription.limits.petsPerTutor} pets</strong>
            {subscription.usage.maxPetsPerTutor > 0 && (
              <span className="block text-[11px] text-slate-400">
                Maior cadastro atual: {subscription.usage.maxPetsPerTutor} pet(s)
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <UsageBar
            label="Tutores cadastrados"
            current={subscription.usage.tutors}
            limit={subscription.limits.tutors}
            icon="ph-users"
          />
          <UsageBar
            label="Agendamentos no mês"
            current={subscription.usage.monthlyAppointments}
            limit={subscription.limits.monthlyAppointments}
            icon="ph-calendar-check"
          />
          <UsageBar
            label="Veterinários na equipe"
            current={subscription.usage.veterinarians}
            limit={subscription.limits.veterinarians}
            icon="ph-user-list"
          />
        </div>

        {subscription.downgradeLimitations.length > 0 && (
          <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
            <h3 className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
              <i className="ph ph-warning-circle text-base"></i>
              Limites ativos após redução de plano (dados históricos preservados)
            </h3>
            {subscription.downgradeLimitations.map((lim) => (
              <p key={lim.resource} className="text-xs text-amber-800">
                &bull; {lim.message}
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Comparativo dos 4 Planos */}
      <div>
        <div className="mb-3">
          <h3 className="text-base font-bold text-slate-800">Comparativo de Planos</h3>
          <p className="text-xs text-slate-500">
            Evolua conforme o crescimento da sua clínica. Alterações preservam 100% do seu histórico.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {subscription.catalog.map((item) => {
            const isCurrent = item.plan === subscription.plan;
            const targetIdx = PLAN_ORDER.indexOf(item.plan);
            const isUpgrade = targetIdx > currentIdx;

            return (
              <div
                key={item.plan}
                className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                  isCurrent
                    ? 'bg-emerald-50/40 border-emerald-400 shadow-md ring-1 ring-emerald-400/40'
                    : item.plan === 'PREMIUM'
                      ? 'bg-gradient-to-b from-amber-50/50 to-white border-amber-200 shadow-sm'
                      : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h4 className="text-base font-bold text-slate-800">{item.name}</h4>
                    {isCurrent ? (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                        Atual
                      </span>
                    ) : item.badge ? (
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          item.plan === 'PREMIUM'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-indigo-50 text-indigo-700'
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed min-h-[36px]">
                    {item.tagline}
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-200/70 grid grid-cols-2 gap-1.5 text-[11px] text-slate-600">
                    <span>
                      <strong className="text-slate-800">
                        {item.limits.tutors === null || !Number.isFinite(item.limits.tutors) ? 'Ilimitados' : item.limits.tutors}
                      </strong> tutores
                    </span>
                    <span>
                      <strong className="text-slate-800">{item.limits.petsPerTutor}</strong> pets/tutor
                    </span>
                    <span>
                      <strong className="text-slate-800">
                        {item.limits.monthlyAppointments === null || !Number.isFinite(item.limits.monthlyAppointments) ? 'Ilimitados' : item.limits.monthlyAppointments}
                      </strong> ag./mês
                    </span>
                    <span>
                      <strong className="text-slate-800">{item.limits.veterinarians}</strong> vets
                    </span>
                  </div>

                  <ul className="mt-4 space-y-2">
                    {item.highlights.map((h) => (
                      <li key={h} className="text-xs text-slate-600 flex items-start gap-2">
                        <i className="ph ph-check-circle text-emerald-500 text-sm shrink-0 mt-0.5"></i>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent || changingPlan !== null}
                  onClick={() => handlePlanSwitch(item.plan)}
                  className={`mt-5 w-full py-2.5 px-3 rounded-xl text-xs font-semibold transition-colors ${
                    isCurrent
                      ? 'bg-emerald-100 text-emerald-800 cursor-default'
                      : isUpgrade
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-sm'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer'
                  }`}
                >
                  {changingPlan === item.plan
                    ? 'Atualizando...'
                    : isCurrent
                      ? 'Plano em uso'
                      : isUpgrade
                        ? `Migrar para ${item.name}`
                        : `Alterar para ${item.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Lembretes para a equipe da clínica (Básico+ / Plus+) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <i className="ph ph-bell-ringing text-emerald-600 text-lg"></i>
              Lembretes Internos para a Equipe
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {canReminders
                ? 'Configure alertas de consultas próximas para os usuários da clínica.'
                : 'Disponível a partir do plano Básico, com personalização avançada no Plus.'}
            </p>
          </div>
          {!canReminders && (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
              Plano Básico+
            </span>
          )}
        </div>

        <div className={`grid grid-cols-1 sm:grid-cols-3 gap-3 ${!canReminders ? 'opacity-55 pointer-events-none' : ''}`}>
          <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <span className="text-xs font-semibold text-slate-700">Ativar lembretes no painel</span>
            <input
              type="checkbox"
              disabled={!canReminders || savingReminders}
              checked={subscription.reminderSettings.enabled}
              onChange={(e) => handleToggleReminder({ enabled: e.target.checked })}
              className="accent-emerald-600 w-4 h-4"
            />
          </label>

          <div className={`p-3 rounded-xl bg-slate-50 border border-slate-200 ${!canAdvancedReminders ? 'opacity-65' : ''}`}>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Antecedência {!canAdvancedReminders && '(Plus+)'}
            </label>
            <select
              disabled={!canAdvancedReminders || savingReminders}
              value={subscription.reminderSettings.leadHours}
              onChange={(e) =>
                handleToggleReminder({ leadHours: Number(e.target.value) as 12 | 24 | 48 })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700"
            >
              <option value={12}>12 horas antes</option>
              <option value={24}>24 horas antes</option>
              <option value={48}>48 horas antes</option>
            </select>
          </div>

          <label className={`flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer ${!canAdvancedReminders ? 'opacity-65' : ''}`}>
            <span className="text-xs font-semibold text-slate-700">
              Resumo por e-mail {!canAdvancedReminders && '(Plus+)'}
            </span>
            <input
              type="checkbox"
              disabled={!canAdvancedReminders || savingReminders}
              checked={subscription.reminderSettings.notifyEmail}
              onChange={(e) => handleToggleReminder({ notifyEmail: e.target.checked })}
              className="accent-emerald-600 w-4 h-4"
            />
          </label>
        </div>
      </div>
    </div>
  );
};
