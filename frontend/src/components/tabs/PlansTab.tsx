'use client';

import React, { useState } from 'react';
import type { ClinicPlan, ReminderSettings, SubscriptionSnapshot } from '@vetcare/shared';

interface PlansTabProps {
  subscription: SubscriptionSnapshot | null;
  loading: boolean;
  onChangePlan: (plan: ClinicPlan) => Promise<SubscriptionSnapshot>;
  onSaveReminders: (settings: Partial<ReminderSettings>) => Promise<ReminderSettings>;
  onNotify: (toast: {
    type: 'success' | 'error' | 'warning' | 'info';
    title: string;
    message: string;
  }) => void;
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
  const barColor =
    isExceeded || isAtLimit ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-brand-primary';

  return (
    <div className="rounded-2xl border border-line bg-surface-muted p-4">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-xs font-bold text-content-primary">
          <i className={`ph ${icon} text-base text-brand-text`} aria-hidden="true"></i>
          {label}
        </span>
        <span
          className={`font-display text-xs font-extrabold tabular-nums ${
            isExceeded || isAtLimit ? 'text-rose-600' : 'text-content-strong'
          }`}
        >
          {isUnlimited ? `${current} / Ilimitado` : `${current} / ${limit}`}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-raised">
        <div
          className={`h-full rounded-full transition-all duration-300 ${isUnlimited ? 'bg-brand-primary' : barColor}`}
          style={{ width: isUnlimited ? '100%' : `${pct}%` }}
        />
      </div>
      {isAtLimit && (
        <p className="mt-1.5 text-[11px] font-semibold text-rose-600">
          Capacidade máxima atingida neste recurso.
        </p>
      )}
      {isExceeded && (
        <p className="mt-1.5 text-[11px] font-semibold text-amber-700">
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
      <div className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-surface p-8 text-center text-sm text-content-muted shadow-card">
        <i className="ph ph-spinner animate-spin text-3xl text-brand" aria-hidden="true" />
        Carregando informações do plano e capacidade...
      </div>
    );
  }

  if (!subscription) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-6 text-sm text-content-secondary shadow-card">
        Não foi possível carregar os dados da assinatura no momento.
      </div>
    );
  }

  const currentIdx = PLAN_ORDER.indexOf(subscription.plan);
  const canReminders = subscription.features.includes('CLINIC_REMINDERS');
  const canAdvancedReminders = subscription.features.includes('ADVANCED_REMINDERS');
  const currentPlanName =
    subscription.catalog.find((c) => c.plan === subscription.plan)?.name || subscription.plan;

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
    <div className="max-w-6xl space-y-5">
      {/* Resumo do Plano Atual + Barras de Uso */}
      <section className="rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-7">
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
              <i className="ph ph-crown text-2xl" aria-hidden="true"></i>
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-content-muted">
                  Assinatura Atual
                </span>
                <span className="rounded-full border border-brand-border bg-brand-subtle px-2.5 py-0.5 text-xs font-bold text-brand-text">
                  Plano {currentPlanName}
                </span>
                {subscription.plan === 'PREMIUM' && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                    <i className="ph ph-crown" aria-hidden="true"></i>
                    Clínica Premium
                  </span>
                )}
              </div>
              <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight text-content-strong">
                {subscription.clinicName}
              </h2>
              <p className="text-xs text-content-secondary sm:text-sm">
                Acompanhe a utilização mensal e a capacidade da sua clínica em tempo real.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface-muted px-4 py-2.5 text-xs text-content-secondary">
            Limite por tutor:{' '}
            <strong className="font-display text-content-strong">
              {subscription.limits.petsPerTutor} pets
            </strong>
            {subscription.usage.maxPetsPerTutor > 0 && (
              <span className="mt-0.5 block text-[11px] text-content-muted">
                Maior cadastro atual: {subscription.usage.maxPetsPerTutor} pet(s)
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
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
          <div className="mt-4 space-y-1.5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <i className="ph ph-warning-circle text-base" aria-hidden="true"></i>
              Limites ativos após redução de plano (dados históricos preservados)
            </h3>
            {subscription.downgradeLimitations.map((lim) => (
              <p key={lim.resource} className="text-xs text-amber-800">
                &bull; {lim.message}
              </p>
            ))}
          </div>
        )}
      </section>

      {/* Comparativo dos 4 Planos */}
      <section>
        <div className="mb-4">
          <h3 className="font-display text-lg font-extrabold tracking-tight text-content-strong">
            Comparativo de Planos
          </h3>
          <p className="mt-0.5 text-xs text-content-secondary sm:text-sm">
            Evolua conforme o crescimento da sua clínica. Alterações preservam 100% do histórico.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {subscription.catalog.map((item) => {
            const isCurrent = item.plan === subscription.plan;
            const targetIdx = PLAN_ORDER.indexOf(item.plan);
            const isUpgrade = targetIdx > currentIdx;

            return (
              <article
                key={item.plan}
                className={`vc-tactile flex flex-col justify-between rounded-2xl border p-5 transition-all hover:-translate-y-0.5 hover:shadow-card-hover ${
                  isCurrent
                    ? 'border-brand-primary bg-brand-subtle/40 shadow-card ring-1 ring-brand/30'
                    : item.plan === 'PREMIUM'
                      ? 'border-amber-200 bg-surface shadow-card'
                      : 'border-line bg-surface shadow-card hover:border-brand-border'
                }`}
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h4 className="font-display text-lg font-extrabold text-content-strong">
                      {item.name}
                    </h4>
                    {isCurrent ? (
                      <span className="rounded-full bg-brand-primary px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                        Atual
                      </span>
                    ) : item.badge ? (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                          item.plan === 'PREMIUM'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-brand-subtle text-brand-text'
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </div>

                  <p className="min-h-[38px] text-xs leading-relaxed text-content-secondary">
                    {item.tagline}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-3 text-[11px] text-content-secondary">
                    <span>
                      <strong className="font-display text-content-strong">
                        {item.limits.tutors === null || !Number.isFinite(item.limits.tutors)
                          ? 'Ilimitados'
                          : item.limits.tutors}
                      </strong>{' '}
                      tutores
                    </span>
                    <span>
                      <strong className="font-display text-content-strong">
                        {item.limits.petsPerTutor}
                      </strong>{' '}
                      pets/tutor
                    </span>
                    <span>
                      <strong className="font-display text-content-strong">
                        {item.limits.monthlyAppointments === null ||
                        !Number.isFinite(item.limits.monthlyAppointments)
                          ? 'Ilimitados'
                          : item.limits.monthlyAppointments}
                      </strong>{' '}
                      ag./mês
                    </span>
                    <span>
                      <strong className="font-display text-content-strong">
                        {item.limits.veterinarians}
                      </strong>{' '}
                      vets
                    </span>
                  </div>

                  <ul className="mt-4 space-y-2">
                    {item.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2 text-xs text-content-secondary">
                        <i
                          className="ph ph-check-circle mt-0.5 shrink-0 text-sm text-brand"
                          aria-hidden="true"
                        ></i>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent || changingPlan !== null}
                  onClick={() => handlePlanSwitch(item.plan)}
                  className={`mt-5 w-full rounded-xl px-4 py-2.5 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                    isCurrent
                      ? 'cursor-default border border-brand-border bg-brand-subtle text-brand-text'
                      : isUpgrade
                        ? 'cursor-pointer bg-brand-primary text-white shadow-brand hover:bg-brand-hover'
                        : 'cursor-pointer border border-line bg-surface-raised text-content-primary hover:bg-surface'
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
              </article>
            );
          })}
        </div>
      </section>

      {/* Lembretes para a equipe da clínica */}
      <section className="rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-7">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-brand-text">
              <i className="ph ph-bell-ringing text-xl" aria-hidden="true"></i>
            </span>
            <div>
              <h3 className="font-display text-base font-extrabold text-content-strong">
                Lembretes Internos para a Equipe
              </h3>
              <p className="mt-0.5 text-xs text-content-secondary">
                {canReminders
                  ? 'Configure alertas de consultas próximas para os usuários da clínica.'
                  : 'Disponível a partir do plano Básico, com personalização avançada no Plus.'}
              </p>
            </div>
          </div>
          {!canReminders && (
            <span className="w-fit rounded-full border border-line bg-surface-raised px-3 py-1 text-[11px] font-bold text-content-secondary">
              Plano Básico+
            </span>
          )}
        </div>

        <div
          className={`grid grid-cols-1 gap-3 sm:grid-cols-3 ${!canReminders ? 'pointer-events-none opacity-55' : ''}`}
        >
          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-line bg-surface-muted p-4 transition-colors hover:border-brand-border">
            <span className="text-xs font-bold text-content-primary">
              Ativar lembretes no painel
            </span>
            <input
              type="checkbox"
              disabled={!canReminders || savingReminders}
              checked={subscription.reminderSettings.enabled}
              onChange={(e) => handleToggleReminder({ enabled: e.target.checked })}
              className="h-4 w-4 accent-[#0f7a49]"
            />
          </label>

          <div
            className={`rounded-2xl border border-line bg-surface-muted p-4 ${!canAdvancedReminders ? 'opacity-65' : ''}`}
          >
            <label className="mb-1.5 block text-[11px] font-bold text-content-secondary">
              Antecedência {!canAdvancedReminders && '(Plus+)'}
            </label>
            <select
              disabled={!canAdvancedReminders || savingReminders}
              value={subscription.reminderSettings.leadHours}
              onChange={(e) =>
                handleToggleReminder({ leadHours: Number(e.target.value) as 12 | 24 | 48 })
              }
              className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-content-primary focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
            >
              <option value={12}>12 horas antes</option>
              <option value={24}>24 horas antes</option>
              <option value={48}>48 horas antes</option>
            </select>
          </div>

          <label
            className={`flex cursor-pointer items-center justify-between rounded-2xl border border-line bg-surface-muted p-4 transition-colors hover:border-brand-border ${!canAdvancedReminders ? 'opacity-65' : ''}`}
          >
            <span className="text-xs font-bold text-content-primary">
              Resumo por e-mail {!canAdvancedReminders && '(Plus+)'}
            </span>
            <input
              type="checkbox"
              disabled={!canAdvancedReminders || savingReminders}
              checked={subscription.reminderSettings.notifyEmail}
              onChange={(e) => handleToggleReminder({ notifyEmail: e.target.checked })}
              className="h-4 w-4 accent-[#0f7a49]"
            />
          </label>
        </div>
      </section>
    </div>
  );
};
