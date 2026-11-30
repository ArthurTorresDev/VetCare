'use client';

import React from 'react';

export type SessionTerminationReason =
  | 'USER_NOT_FOUND'
  | 'ACCOUNT_DEACTIVATED'
  | 'CREDENTIALS_CHANGED'
  | 'TOKEN_REVOKED'
  | 'TOKEN_EXPIRED'
  | 'GENERIC';

export interface SessionTerminationDetails {
  reason: SessionTerminationReason;
  customMessage?: string;
}

interface SessionTerminatedModalProps {
  isOpen: boolean;
  details: SessionTerminationDetails | null;
  onConfirm: () => void;
}

export const SessionTerminatedModal: React.FC<SessionTerminatedModalProps> = ({
  isOpen,
  details,
  onConfirm,
}) => {
  if (!isOpen) return null;

  const reason = details?.reason || 'GENERIC';

  let title = 'Sua sessão foi encerrada';
  let badgeLabel = 'Acesso Interrompido';
  let badgeColor = 'bg-amber-50 text-amber-800 border-amber-200';
  let iconName = 'lock';
  let iconBg = 'from-amber-500 to-amber-700';
  let description =
    'Identificamos que sua conta foi excluída, desativada ou que suas credenciais foram alteradas. Por motivos de segurança, seu acesso ao VetCare foi interrompido. Para continuar, será necessário realizar uma nova autenticação.';

  if (reason === 'USER_NOT_FOUND') {
    title = 'Conta excluída ou não encontrada';
    badgeLabel = 'Cadastro Inexistente';
    badgeColor = 'bg-rose-50 text-rose-800 border-rose-200';
    iconName = 'person_off';
    iconBg = 'from-rose-500 to-rose-700';
    description =
      'Identificamos que sua conta ou seu vínculo de acesso ao VetCare foi removido do sistema. Por motivos de segurança, sua sessão foi interrompida e nenhum dado adicional pode ser acessado.';
  } else if (reason === 'ACCOUNT_DEACTIVATED') {
    title = 'Conta desativada';
    badgeLabel = 'Acesso Suspenso';
    badgeColor = 'bg-orange-50 text-orange-800 border-orange-200';
    iconName = 'lock_person';
    iconBg = 'from-orange-500 to-orange-700';
    description =
      'Esta conta foi desativada pela administração da clínica. Por questões de segurança, a sessão atual foi suspensa. Para reativar seu acesso, procure o administrador responsável.';
  } else if (reason === 'CREDENTIALS_CHANGED') {
    title = 'Credenciais alteradas';
    badgeLabel = 'Nova Autenticação Obrigatória';
    badgeColor = 'bg-teal-50 text-teal-800 border-teal-200';
    iconName = 'key';
    iconBg = 'from-[#0a5f7a] to-[#15965B]';
    description =
      details?.customMessage ||
      'Identificamos que as credenciais da sua conta (senha de acesso) foram alteradas recentemente. Por motivos de segurança, todas as sessões anteriores foram invalidadas. Por favor, autentique-se novamente com sua nova senha.';
  } else if (reason === 'TOKEN_EXPIRED') {
    title = 'Sessão expirada';
    badgeLabel = 'Tempo Limite Atingido';
    badgeColor = 'bg-blue-50 text-blue-800 border-blue-200';
    iconName = 'schedule';
    iconBg = 'from-blue-600 to-slate-700';
    description =
      'O tempo de validade da sua sessão expirou. Para proteger as informações e garantir a segurança dos atendimentos, realize login novamente.';
  }

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="session-alert-title"
      aria-describedby="session-alert-desc"
      className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white p-7 sm:p-8 shadow-2xl border border-slate-100 transition-all transform scale-100"
        style={{
          boxShadow: '0 25px 50px -12px rgba(18, 27, 47, 0.25), 0 0 1px 1px rgba(0, 0, 0, 0.05)',
          fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        }}
      >
        {/* Glow decorativo de fundo */}
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-48 w-48 rounded-full bg-emerald-200/40 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-48 w-48 rounded-full bg-slate-200/50 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col items-center text-center">
          {/* Ícone de destaque com gradiente */}
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${iconBg} text-white shadow-xl mb-5`}
          >
            <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
              {iconName}
            </span>
          </div>

          {/* Badge de status */}
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border mb-3 ${badgeColor}`}
          >
            {badgeLabel}
          </span>

          {/* Título */}
          <h2 id="session-alert-title" className="text-xl font-bold tracking-tight text-slate-900 mb-2">
            {title}
          </h2>

          {/* Descrição clara e amigável */}
          <p id="session-alert-desc" className="text-sm leading-relaxed text-slate-600 mb-6">
            {description}
          </p>

          {/* Alerta de proteção de dados */}
          <div className="w-full flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-left mb-6">
            <span className="material-symbols-outlined text-[18px] text-slate-500 mt-0.5 flex-shrink-0">
              security
            </span>
            <p className="text-xs text-slate-500 leading-snug">
              Seu acesso às funcionalidades e registros foi bloqueado preventivamente para resguardar a integridade dos dados da clínica.
            </p>
          </div>

          {/* Botão de ação explícito */}
          <button
            type="button"
            onClick={onConfirm}
            className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl font-bold text-sm text-white bg-gradient-to-r from-[#0a5f7a] to-[#15965B] hover:opacity-95 shadow-lg shadow-emerald-900/15 cursor-pointer transition-all transform active:scale-[0.98]"
          >
            <span>Ir para a tela de login</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
