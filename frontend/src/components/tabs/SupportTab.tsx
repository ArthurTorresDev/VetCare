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
  const whatsappUrl = `https://wa.me/5511999999999?text=${whatsappText}`;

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
    <div className="space-y-5 max-w-5xl">
      {/* Suporte via WhatsApp */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <i className="ph ph-whatsapp-logo text-2xl"></i>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-800">
                  Suporte Dedicado via WhatsApp
                </h2>
                {isPremium && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                    Prioridade Premium
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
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
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl inline-flex items-center gap-2 shadow-sm transition-colors shrink-0"
            >
              <i className="ph ph-whatsapp-logo text-lg"></i>
              {isPremium ? 'Abrir Suporte Prioritário' : 'Iniciar Atendimento'}
            </a>
          ) : (
            <button
              type="button"
              onClick={onGoToPlans}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-xl inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer shrink-0"
            >
              <i className="ph ph-arrow-up-right text-base"></i>
              Liberar no Plano Plus
            </button>
          )}
        </div>
      </div>

      {/* Experiência Exclusiva Premium */}
      {isPremium ? (
        <>
          {/* Acesso Antecipado (Feature Flags) */}
          <div className="bg-white rounded-2xl border border-amber-200/80 p-5 sm:p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full mb-2">
                  <i className="ph ph-flask"></i> Programa Beta • Clínica Premium
                </span>
                <h3 className="text-base font-bold text-slate-800">
                  Acesso Antecipado a Novos Recursos
                </h3>
                <p className="text-xs text-slate-500">
                  Ative ou desative funcionalidades experimentais antes do lançamento geral.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {BETA_FEATURES.map((item) => {
                const enabled = Boolean(subscription?.earlyAccessFlags?.[item.key]);
                return (
                  <div
                    key={item.key}
                    className={`p-3.5 rounded-xl border transition-colors ${
                      enabled
                        ? 'bg-emerald-50/50 border-emerald-200'
                        : 'bg-slate-50/70 border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <h4 className="text-xs font-bold text-slate-800">{item.title}</h4>
                      <button
                        type="button"
                        disabled={togglingFlag === item.key}
                        onClick={() => handleToggleFlag(item.key, enabled)}
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                          enabled
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                        }`}
                      >
                        {enabled ? 'Ativo' : 'Ativar'}
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Canal Direto de Sugestões + Materiais Exclusivos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 mb-1">
                <i className="ph ph-chats-circle text-indigo-600 text-lg"></i>
                Canal Direto com o Desenvolvimento
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Envie sugestões de melhorias, participe de testes ou responda à pesquisa de satisfação.
              </p>

              <form onSubmit={handleFeedbackSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ClinicFeedbackCategory)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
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
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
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
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
                />

                <textarea
                  rows={3}
                  placeholder="Descreva como essa melhoria ajudaria a rotina da sua clínica..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
                />

                {feedbackNotice && (
                  <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
                    {feedbackNotice}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer transition-colors"
                >
                  {submitting ? 'Enviando...' : 'Enviar para Equipe VetCare'}
                </button>
              </form>

              {feedbackList.length > 0 && (
                <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 max-h-48 overflow-y-auto">
                  <p className="text-[11px] font-bold uppercase text-slate-400">
                    Seus envios recentes
                  </p>
                  {feedbackList.map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-800">{item.title}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                          {item.status}
                        </span>
                      </div>
                      <p className="text-slate-500 mt-0.5 line-clamp-2">{item.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Materiais Exclusivos */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2 mb-1">
                <i className="ph ph-book-open-text text-amber-600 text-lg"></i>
                Materiais Exclusivos & Novidades
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Conteúdos práticos de orientação preparados para clínicas do programa Premium.
              </p>

              <div className="space-y-3">
                {EXCLUSIVE_MATERIALS.map((mat) => (
                  <div
                    key={mat.title}
                    className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      {mat.tag}
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-800 mt-2">
                      {mat.title}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{mat.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="bg-gradient-to-br from-amber-50 to-white rounded-2xl border border-amber-200/80 p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full mb-2">
                <i className="ph ph-crown"></i> Experiência Exclusiva Premium
              </span>
              <h3 className="text-base font-bold text-slate-800">
                Acesso Antecipado, Canal de Sugestões e Atendimento Prioritário
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
                Clínicas Premium testam novos recursos em primeira mão via feature flags, influenciam
                o roadmap do produto e recebem suporte prioritário.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToPlans}
              className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-xl cursor-pointer transition-colors shrink-0"
            >
              Ver Plano Premium
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
