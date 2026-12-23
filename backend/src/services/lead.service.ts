import crypto from 'node:crypto';
import { env } from '../config/env.js';

export type TeamSizeOption = '1-5' | '6-15' | '16+';

export interface CreateLeadInput {
  name?: unknown;
  clinicName?: unknown;
  email?: unknown;
  phone?: unknown;
  teamSize?: unknown;
  message?: unknown;
}

export interface LeadSubmissionResult {
  id: string;
  receivedAt: string;
  deliveryChannel: 'webhook' | 'logged';
}

export class LeadValidationError extends Error {
  public readonly statusCode = 400;
  public readonly code = 'LEAD_VALIDATION_ERROR';
  public readonly details: string[];

  constructor(message: string, details: string[] = []) {
    super(message);
    this.name = 'LeadValidationError';
    this.details = details;
  }
}

const VALID_TEAM_SIZES: readonly TeamSizeOption[] = ['1-5', '6-15', '16+'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

/**
 * Valida, sanitiza e encaminha solicitações públicas de demonstração.
 * Se EMAIL_DELIVERY_URL estiver configurado, encaminha o evento via HTTP POST.
 * Nunca expõe dados pessoais completos em logs de produção.
 */
export class LeadService {
  public async submitDemoRequest(
    input: CreateLeadInput,
    meta: { ip?: string; userAgent?: string } = {},
  ): Promise<LeadSubmissionResult> {
    const name = sanitizeText(input?.name, 120);
    const clinicName = sanitizeText(input?.clinicName, 160);
    const email = sanitizeText(input?.email, 160).toLowerCase();
    const phone = sanitizeText(input?.phone, 32);
    const message = sanitizeText(input?.message, 1000);
    const rawTeamSize = sanitizeText(input?.teamSize, 16);
    const teamSize: TeamSizeOption = VALID_TEAM_SIZES.includes(rawTeamSize as TeamSizeOption)
      ? (rawTeamSize as TeamSizeOption)
      : '1-5';

    const errors: string[] = [];
    if (name.length < 2) errors.push('Informe seu nome.');
    if (clinicName.length < 2) errors.push('Informe o nome da clínica.');
    if (!EMAIL_REGEX.test(email)) errors.push('Informe um e-mail profissional válido.');
    if (phone && phone.replace(/\D/g, '').length < 10) {
      errors.push('Informe um telefone/WhatsApp válido com DDD.');
    }

    if (errors.length > 0) {
      throw new LeadValidationError('Dados inválidos na solicitação de demonstração.', errors);
    }

    const id = crypto.randomUUID();
    const receivedAt = new Date().toISOString();
    const emailDomain = email.split('@')[1] || 'unknown';

    let deliveryChannel: 'webhook' | 'logged' = 'logged';

    if (env.emailDeliveryUrl) {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (env.emailDeliveryToken) {
          headers.Authorization = `Bearer ${env.emailDeliveryToken}`;
        }

        const response = await fetch(env.emailDeliveryUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            type: 'DEMO_REQUEST',
            id,
            receivedAt,
            lead: { name, clinicName, email, phone: phone || undefined, teamSize, message: message || undefined },
          }),
          signal: AbortSignal.timeout(5000),
        });

        if (response.ok) {
          deliveryChannel = 'webhook';
        } else {
          console.warn(
            `[LeadService] Falha ao encaminhar lead id=${id} status=${response.status}`,
          );
        }
      } catch (err) {
        console.warn(`[LeadService] Erro de rede ao encaminhar lead id=${id}`, err);
      }
    }

    if (!env.isTest) {
      // Log seguro sem PII sensível (apenas metadados operacionais)
      console.info(
        `[LeadService] Solicitação registrada id=${id} channel=${deliveryChannel} teamSize=${teamSize} domain=${emailDomain} hasPhone=${Boolean(phone)} ipHash=${crypto
          .createHash('sha256')
          .update(meta.ip || 'unknown')
          .digest('hex')
          .slice(0, 12)}`,
      );
    }

    return {
      id,
      receivedAt,
      deliveryChannel,
    };
  }
}

export const leadService = new LeadService();
