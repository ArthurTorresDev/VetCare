'use client';

import React, { useEffect, useState } from 'react';
import type {
  ClinicFeedbackCategory,
  ClinicFeedbackItem,
  SubscriptionSnapshot,
} from '@vetcare/shared';
import {
  fetchPremiumFeedback,
  submitPremiumFeedback,
} from '../../services/subscription.service';

interface SupportTabProps {
  subscription: SubscriptionSnapshot | null;
  onToggleEarlyAccess: (flag: string, enabled: boolean) => Promise<unknown>;
  onGoToPlans: () => void;
}

const BETA_FEATURES = [
  {
    key: 'compact_agenda_density',
    title: 'Modo Compacto na Grade de Agenda',
    description: 'Visualização condensada para clínicas com alto volume diário.',
  },
  {
    key: 'smart_triage_summary',
    title: 'Resumo Rápido de Triagem no Card',
    description: 'Destaca sinais de alerta da triagem diretamente no cartão da consulta.',
  },
  {
    key: 'quick_whatsapp_confirm',
    title: 'Atalho de Confirmação via WhatsApp',
    description: 'Botão de mensagem rápida pré-preenchida para confirmar presença com o tutor.',
  },
];

const EXCLUSIVE_MATERIALS = [
  {
    title: 'Guia de Produtividade: Agenda sem Furos',
    tag: 'Boas Práticas',
    summary: 'Como reduzir faltas usando confirmações prévias e buffers de higienização.',
  },
  {
    title: 'Checklist de Implantação para Equipes Veterinárias',
    tag: 'Gestão Clínica',
    summary: 'Padronize serviços, durações e atendimentos entre recepção e veterinários.',
  },
  {
    title: 'Novidades do Produto & Roadmap Trimestral',
    tag: 'Exclusivo Premium',
    summary: 'Acompanhe as próximas entregas e vote nas melhorias prioritárias.',
  },
];

const FIELD_CLASS =
  'w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-xs text-content-primary placeholder:text-content-muted transition-colors hover:border-line-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25';

export const SupportTab: React.FC<SupportTabProps> = ({
  subscription,
  onToggleEarlyAccess,
  onGoToPlans,
}) => {
  const plan = subscription?.plan || 'FREE';
  const hasWhatsapp = subscription?.features.includes('WHATSAPP_SUPPORT') ?? false;
  const isPremium = plan === 'PREMIUM';

  const [feedbackList, setFeedbackList] = useState<ClinicFeedbackItem[]>([]);
  const [category, setCategory] = useState<ClinicFeedbackCategory>('SUGGESTION');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [submitting, setSubmitting] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [togglingFlag, setTogglingFlag] = useState<string | null>(null);

  useEffect(() => {
    if (!isPremium) return;
    fetchPremiumFeedback()
      .then(setFeedbackList)
      .catch(() => setFeedbackList([]));
  }, [isPremium]);

  const whatsappText = encodeURIComponent(
    `Olá equipe VetCare!${isPremium ? ' [ATENDIMENTO PRIORITÁRIO PREMIUM]' : ''}\nClínica: ${
      subscription?.clinicName || 'VetCare'
    }\nPlano: ${plan}\nPreciso de suporte com:`,
  );
  const whatsappUrl = `https://wa.me/5532998150223?text=${whatsappText}`;

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSubmitting(true);
    setFeedbackNotice(null);
    try {
      const created = await submitPremiumFeedback({
        category,
        title: title.trim(),
        message: message.trim(),
        rating: category === 'SURVEY' ? rating : undefined,
      });
      setFeedbackList((prev) => [created, ...prev]);
      setTitle('');
      setMessage('');
      setFeedbackNotice('Sugestão registrada com sucesso! Nossa equipe de produto agradece.');
    } catch (err: any) {
      setFeedbackNotice(err?.message || 'Não foi possível enviar sua sugestão.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleFlag = async (flagKey: string, currentValue: boolean) => {
    setTogglingFlag(flagKey);
    try {
      await onToggleEarlyAccess(flagKey, !currentValue);
    } finally {
      setTogglingFlag(null);
    }
  };

  return (
    <div className="max-w-5xl space-y-5">
      {/* Suporte via WhatsApp */}
      <section className="rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
              <i className="ph ph-whatsapp-logo text-2xl" aria-hidden="true"></i>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-extrabold tracking-tight text-content-strong sm:text-xl">
                  Suporte Dedicado via WhatsApp
                </h2>
                {isPremium && (
                  <span className="rounded-full border border-amber-200 bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    Prioridade Premium
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-content-secondary sm:text-sm">
                {hasWhatsapp
                  ? 'Fale diretamente com nosso time de suporte levando os dados da sua clínica já preenchidos.'
                  : 'Disponível a partir do plano Plus. No Premium você conta com fila de atendimento prioritário.'}
              </p>
            </div>
          </div>

          {hasWhatsapp ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="vc-tactile inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-primary px-5 py-3 text-xs font-bold text-white shadow-brand transition hover:-translate-y-0.5 hover:bg-brand-hover sm:text-sm"
            >
              <i className="ph ph-whatsapp-logo text-lg" aria-hidden="true"></i>
              {isPremium ? 'Abrir Suporte Prioritário' : 'Iniciar Atendimento'}
            </a>
          ) : (
            <button
              type="button"
              onClick={onGoToPlans}
              className="vc-tactile inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-brand-primary px-5 py-3 text-xs font-bold text-white shadow-brand transition hover:-translate-y-0.5 hover:bg-brand-hover sm:text-sm"
            >
              <i className="ph ph-arrow-up-right text-base" aria-hidden="true"></i>
              Liberar no Plano Plus
            </button>
          )}
        </div>
      </section>

      {/* Experiência Exclusiva Premium */}
      {isPremium ? (
        <>
          <section className="rounded-3xl border border-amber-200/80 bg-surface p-5 shadow-card sm:p-7">
            <div className="mb-5">
              <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                <i className="ph ph-flask" aria-hidden="true"></i>
                Programa Beta &bull; Clínica Premium
              </span>
              <h3 className="font-display text-lg font-extrabold text-content-strong">
                Acesso Antecipado a Novos Recursos
              </h3>
              <p className="mt-0.5 text-xs text-content-secondary">
                Ative ou desative funcionalidades experimentais antes do lançamento geral.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
              {BETA_FEATURES.map((item) => {
                const enabled = Boolean(subscription?.earlyAccessFlags?.[item.key]);
                return (
                  <div
                    key={item.key}
                    className={`rounded-2xl border p-4 transition-colors ${
                      enabled
                        ? 'border-brand-border bg-brand-subtle/60'
                        : 'border-line bg-surface-muted'
                    }`}
                  >
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <h4 className="font-display text-xs font-bold text-content-strong">
                        {item.title}
                      </h4>
                      <button
                        type="button"
                        disabled={togglingFlag === item.key}
                        onClick={() => handleToggleFlag(item.key, enabled)}
                        className={`shrink-0 cursor-pointer rounded-full px-3 py-0.5 text-[11px] font-bold transition-colors ${
                          enabled
                            ? 'bg-brand-primary text-white'
                            : 'border border-line bg-surface-raised text-content-secondary hover:bg-surface'
                        }`}
                      >
                        {enabled ? 'Ativo' : 'Ativar'}
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed text-content-secondary">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section className="rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-6">
              <div className="mb-4 flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-brand-text">
                  <i className="ph ph-chats-circle text-xl" aria-hidden="true"></i>
                </span>
                <div>
                  <h3 className="font-display text-base font-extrabold text-content-strong">
                    Canal Direto com o Desenvolvimento
                  </h3>
                  <p className="mt-0.5 text-xs text-content-secondary">
                    Envie sugestões de melhorias ou responda à pesquisa de satisfação.
                  </p>
                </div>
              </div>

              <form onSubmit={handleFeedbackSubmit} className="space-y-3">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ClinicFeedbackCategory)}
                    className={FIELD_CLASS}
                  >
                    <option value="SUGGESTION">Sugestão de funcionalidade</option>
                    <option value="IMPROVEMENT">Pedido de melhoria</option>
                    <option value="BETA_TEST">Feedback de recurso beta</option>
                    <option value="SURVEY">Pesquisa de satisfação</option>
                  </select>

                  {category === 'SURVEY' && (
                    <select
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className={FIELD_CLASS}
                    >
                      <option value={5}>Nota 5 — Excelente</option>
                      <option value={4}>Nota 4 — Muito bom</option>
                      <option value={3}>Nota 3 — Bom</option>
                      <option value={2}>Nota 2 — Regular</option>
                      <option value={1}>Nota 1 — Precisa melhorar</option>
                    </select>
                  )}
                </div>

                <input
                  type="text"
                  placeholder="Título resumido da sugestão"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className={FIELD_CLASS}
                />

                <textarea
                  rows={3}
                  placeholder="Descreva como essa melhoria ajudaria a rotina da sua clínica..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  className={FIELD_CLASS}
                />

                {feedbackNotice && (
                  <p className="rounded-xl border border-brand-border bg-brand-subtle p-3 text-xs font-semibold text-brand-text">
                    {feedbackNotice}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="vc-tactile cursor-pointer rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-bold text-white shadow-brand transition hover:bg-brand-hover disabled:opacity-50"
                >
                  {submitting ? 'Enviando...' : 'Enviar para Equipe VetCare'}
                </button>
              </form>

              {feedbackList.length > 0 && (
                <div className="mt-4 max-h-48 space-y-2 overflow-y-auto border-t border-line pt-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-content-muted">
                    Seus envios recentes
                  </p>
                  {feedbackList.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-line bg-surface-muted p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-content-strong">{item.title}</span>
                        <span className="rounded-full border border-brand-border bg-brand-subtle px-2 py-0.5 text-[10px] font-bold text-brand-text">
                          {item.status}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-content-secondary">{item.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-6">
              <div className="mb-4 flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <i className="ph ph-book-open-text text-xl" aria-hidden="true"></i>
                </span>
                <div>
                  <h3 className="font-display text-base font-extrabold text-content-strong">
                    Materiais Exclusivos & Novidades
                  </h3>
                  <p className="mt-0.5 text-xs text-content-secondary">
                    Conteúdos práticos preparados para clínicas do programa Premium.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {EXCLUSIVE_MATERIALS.map((mat) => (
                  <div
                    key={mat.title}
                    className="rounded-2xl border border-line bg-surface-muted p-4 transition-colors hover:border-brand-border"
                  >
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                      {mat.tag}
                    </span>
                    <h4 className="mt-2 font-display text-sm font-bold text-content-strong">
                      {mat.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-content-secondary">
                      {mat.summary}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      ) : (
        <section className="rounded-3xl bg-gradient-to-br from-[#0F7A49] to-[#0B5031] p-6 text-white shadow-card-hover sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold text-brand-100">
                <i className="ph ph-crown" aria-hidden="true"></i>
                Experiência Exclusiva Premium
              </span>
              <h3 className="font-display text-xl font-extrabold leading-tight sm:text-2xl">
                Acesso antecipado, canal direto e atendimento prioritário
              </h3>
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-emerald-100 sm:text-sm">
                Clínicas Premium testam novos recursos em primeira mão, influenciam o roadmap do
                produto e recebem suporte prioritário.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToPlans}
              className="vc-tactile shrink-0 cursor-pointer rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#0C643C] transition hover:bg-emerald-50"
            >
              Ver Plano Premium
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
