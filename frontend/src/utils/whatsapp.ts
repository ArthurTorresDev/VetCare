import {
  AppointmentDetailedView,
  formatDateBR,
  formatTimeBR,
} from '@vetcare/shared';

export type WhatsAppMessageKind = 'confirmacao' | 'lembrete' | 'retorno' | 'contato';

/**
 * Normaliza telefone brasileiro para uso em links wa.me (DDI 55 + DDD + número).
 * Retorna null quando não houver dígitos suficientes para um número válido.
 */
export function normalizeBrazilianPhone(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) return null;

  // Já possui DDI 55 (12 ou 13 dígitos: 55 + DDD + 8/9 dígitos)
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    return digits;
  }

  // Número nacional com DDD (10 ou 11 dígitos)
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }

  return digits.length >= 12 ? digits : null;
}

/**
 * Gera a mensagem pré-preenchida adequada ao status do agendamento.
 */
export function buildWhatsAppAppointmentMessage(
  appointment: AppointmentDetailedView,
  kind: WhatsAppMessageKind,
): string {
  const tutor = appointment.clientName || 'Tutor(a)';
  const pet = appointment.petName || 'seu pet';
  const service = appointment.serviceName || 'atendimento';
  const vet = appointment.veterinarianName ? ` com ${appointment.veterinarianName}` : '';
  const dateBR = formatDateBR(appointment.startTime);
  const timeBR = formatTimeBR(appointment.startTime);

  switch (kind) {
    case 'confirmacao':
      return [
        `Olá, ${tutor}! Tudo bem?`,
        `Passando para confirmar o agendamento de *${service}* do(a) *${pet}*${vet} para *${dateBR} às ${timeBR}*.`,
        'Você confirma a presença? Caso precise remarcar, basta responder por aqui.',
      ].join('\n\n');
    case 'lembrete':
      return [
        `Olá, ${tutor}!`,
        `Lembramos que *${pet}* tem *${service}* agendado(a)${vet} em *${dateBR} às ${timeBR}*.`,
        'Qualquer dúvida ou imprevisto, estamos à disposição por aqui!',
      ].join('\n\n');
    case 'retorno':
      return [
        `Olá, ${tutor}! Como está o(a) *${pet}* após o atendimento de *${service}* (${dateBR})?`,
        'Se precisar agendar um retorno, vacina ou tirar alguma dúvida, responda esta mensagem.',
      ].join('\n\n');
    case 'contato':
    default:
      return `Olá, ${tutor}! Entrando em contato sobre o atendimento de *${pet}* (${service} — ${dateBR} às ${timeBR}).`;
  }
}

/**
 * Retorna a URL oficial wa.me pronta para abertura em nova aba (custo operacional zero).
 */
export function buildWhatsAppAppointmentUrl(
  appointment: AppointmentDetailedView,
  kind: WhatsAppMessageKind,
): string | null {
  const normalizedPhone = normalizeBrazilianPhone(appointment.clientPhone);
  if (!normalizedPhone) return null;

  const message = buildWhatsAppAppointmentMessage(appointment, kind);
  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
}

/**
 * Define o melhor tipo de mensagem de WhatsApp de acordo com a situação atual da consulta.
 */
export function getRecommendedWhatsAppKind(
  status: AppointmentDetailedView['status'],
): { kind: WhatsAppMessageKind; label: string } {
  switch (status) {
    case 'AGENDADO':
      return { kind: 'confirmacao', label: 'Confirmar no WhatsApp' };
    case 'CONFIRMADO':
      return { kind: 'lembrete', label: 'Lembrar no WhatsApp' };
    case 'CONCLUIDO':
      return { kind: 'retorno', label: 'Acompanhar no WhatsApp' };
    default:
      return { kind: 'contato', label: 'Falar no WhatsApp' };
  }
}
