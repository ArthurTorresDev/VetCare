import crypto from 'node:crypto';
import type { ClinicPlan } from '@vetcare/shared';
import { env } from '../config/env.js';
import { db } from '../database/db.js';
import { invalidateSubscriptionCache, subscriptionService } from './subscription.service.js';

export type PaidClinicPlan = Exclude<ClinicPlan, 'FREE'>;
export type BillingTransactionStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'REFUNDED' | 'CANCELED';

export interface BillingTransaction {
  id: string;
  clinicId: string;
  userId: string;
  provider: 'MERCADO_PAGO';
  providerPreferenceId?: string | null;
  providerPaymentId?: string | null;
  plan: PaidClinicPlan;
  amountBrl: number;
  status: BillingTransactionStatus;
  rawStatus?: string | null;
  paidAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlanPricingItem {
  plan: ClinicPlan;
  amountBrl: number;
  currency: 'BRL';
  billingCycle: 'MONTHLY';
}

/**
 * Tabela central de preços mensais (BRL) do VetCare.
 * Posicionamento competitivo frente a Nuvem Vet (R$ 109), LoopVet (R$ 97,90) e SimplesVet (R$ 359).
 */
export const PLAN_PRICING_BRL: Readonly<Record<ClinicPlan, number>> = {
  FREE: 0,
  BASIC: 49.9,
  PLUS: 99.9,
  PREMIUM: 179.9,
};

const PAID_PLANS: readonly PaidClinicPlan[] = ['BASIC', 'PLUS', 'PREMIUM'];
const SUBSCRIPTION_DURATION_DAYS = 30;
const AMOUNT_TOLERANCE_BRL = 0.01;

const inMemoryTransactions = new Map<string, BillingTransaction>();

export class BillingError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = 'BillingError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function isPaidPlan(plan: string): plan is PaidClinicPlan {
  return (PAID_PLANS as readonly string[]).includes(plan);
}

/**
 * Verifica a assinatura HMAC-SHA256 oficial do Mercado Pago (header x-signature).
 * Formato esperado: "ts=1700000000,v1=<hex>"
 * Manifesto: "id:<data.id>;request-id:<x-request-id>;ts:<ts>;"
 */
export function verifyMercadoPagoWebhookSignature(params: {
  dataId?: string;
  requestId?: string;
  signatureHeader?: string;
  secret: string;
}): boolean {
  const { dataId, requestId, signatureHeader, secret } = params;
  if (!signatureHeader || !secret) return false;

  const parts: Record<string, string> = {};
  for (const segment of signatureHeader.split(',')) {
    const [rawKey, ...rawValue] = segment.split('=');
    const key = rawKey?.trim().toLowerCase();
    const value = rawValue.join('=').trim();
    if (key && value) parts[key] = value;
  }

  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1) return false;

  const manifestParts: string[] = [];
  if (dataId) manifestParts.push(`id:${String(dataId).toLowerCase()};`);
  if (requestId) manifestParts.push(`request-id:${requestId};`);
  manifestParts.push(`ts:${ts};`);
  const manifest = manifestParts.join('');

  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(manifest)
    .digest('hex');

  const providedBuf = Buffer.from(v1, 'utf8');
  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return false;

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

interface ParsedExternalReference {
  clinicId: string;
  userId: string;
  plan: PaidClinicPlan;
  transactionId: string;
}

export function parseExternalReference(ref: unknown): ParsedExternalReference | null {
  if (typeof ref !== 'string') return null;
  const parts = ref.split('|');
  if (parts.length !== 4) return null;
  const [clinicId, userId, plan, transactionId] = parts;
  if (!clinicId || !userId || !transactionId || !isPaidPlan(plan)) return null;
  return { clinicId, userId, plan, transactionId };
}

interface MercadoPagoPaymentResponse {
  id: number | string;
  status: string;
  status_detail?: string;
  transaction_amount?: number;
  currency_id?: string;
  external_reference?: string;
  date_approved?: string | null;
}

export class MercadoPagoService {
  public getPricingCatalog(): PlanPricingItem[] {
    return (['FREE', 'BASIC', 'PLUS', 'PREMIUM'] as const).map((plan) => ({
      plan,
      amountBrl: PLAN_PRICING_BRL[plan],
      currency: 'BRL',
      billingCycle: 'MONTHLY',
    }));
  }

  public isConfigured(): boolean {
    return Boolean(env.mercadoPagoAccessToken);
  }

  private mapPaymentStatus(mpStatus: string): BillingTransactionStatus {
    switch (mpStatus.toLowerCase()) {
      case 'approved':
        return 'APPROVED';
      case 'refunded':
      case 'charged_back':
        return 'REFUNDED';
      case 'cancelled':
        return 'CANCELED';
      case 'rejected':
        return 'REJECTED';
      default:
        return 'PENDING';
    }
  }

  private async saveTransaction(tx: BillingTransaction): Promise<BillingTransaction> {
    if (!db.isAvailable()) {
      inMemoryTransactions.set(tx.id, tx);
      return tx;
    }

    const res = await db.query<BillingTransaction>(
      `INSERT INTO billing_transactions (
        id, clinic_id, user_id, provider, provider_preference_id, provider_payment_id,
        plan, amount_brl, status, raw_status, paid_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING
        id,
        clinic_id AS "clinicId",
        user_id AS "userId",
        provider,
        provider_preference_id AS "providerPreferenceId",
        provider_payment_id AS "providerPaymentId",
        plan,
        amount_brl::float AS "amountBrl",
        status,
        raw_status AS "rawStatus",
        paid_at AS "paidAt",
        created_at AS "createdAt",
        updated_at AS "updatedAt"`,
      [
        tx.id,
        tx.clinicId,
        tx.userId,
        tx.provider,
        tx.providerPreferenceId ?? null,
        tx.providerPaymentId ?? null,
        tx.plan,
        tx.amountBrl,
        tx.status,
        tx.rawStatus ?? null,
        tx.paidAt ?? null,
      ],
    );
    return res.rows[0];
  }

  private async findTransactionByPaymentId(paymentId: string): Promise<BillingTransaction | null> {
    if (!db.isAvailable()) {
      for (const tx of inMemoryTransactions.values()) {
        if (tx.providerPaymentId === paymentId) return tx;
      }
      return null;
    }

    const res = await db.query<BillingTransaction>(
      `SELECT
        id,
        clinic_id AS "clinicId",
        user_id AS "userId",
        provider,
        provider_preference_id AS "providerPreferenceId",
        provider_payment_id AS "providerPaymentId",
        plan,
        amount_brl::float AS "amountBrl",
        status,
        raw_status AS "rawStatus",
        paid_at AS "paidAt",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
       FROM billing_transactions
       WHERE provider_payment_id = $1
       LIMIT 1`,
      [paymentId],
    );
    return res.rows[0] ?? null;
  }

  private async findTransactionById(id: string): Promise<BillingTransaction | null> {
    if (!db.isAvailable()) {
      return inMemoryTransactions.get(id) ?? null;
    }

    const res = await db.query<BillingTransaction>(
      `SELECT
        id,
        clinic_id AS "clinicId",
        user_id AS "userId",
        provider,
        provider_preference_id AS "providerPreferenceId",
        provider_payment_id AS "providerPaymentId",
        plan,
        amount_brl::float AS "amountBrl",
        status,
        raw_status AS "rawStatus",
        paid_at AS "paidAt",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
       FROM billing_transactions
       WHERE id = $1
       LIMIT 1`,
      [id],
    );
    return res.rows[0] ?? null;
  }

  private async updateTransactionRecord(
    id: string,
    patch: Partial<Pick<BillingTransaction, 'providerPreferenceId' | 'providerPaymentId' | 'status' | 'rawStatus' | 'paidAt'>>,
  ): Promise<void> {
    if (!db.isAvailable()) {
      const existing = inMemoryTransactions.get(id);
      if (existing) {
        inMemoryTransactions.set(id, {
          ...existing,
          ...patch,
          updatedAt: new Date().toISOString(),
        });
      }
      return;
    }

    await db.query(
      `UPDATE billing_transactions
       SET provider_preference_id = COALESCE($2, provider_preference_id),
           provider_payment_id = COALESCE($3, provider_payment_id),
           status = COALESCE($4, status),
           raw_status = COALESCE($5, raw_status),
           paid_at = COALESCE($6, paid_at),
           updated_at = NOW()
       WHERE id = $1`,
      [
        id,
        patch.providerPreferenceId ?? null,
        patch.providerPaymentId ?? null,
        patch.status ?? null,
        patch.rawStatus ?? null,
        patch.paidAt ?? null,
      ],
    );
  }

  public async listTransactions(clinicId: string): Promise<BillingTransaction[]> {
    if (!db.isAvailable()) {
      return Array.from(inMemoryTransactions.values())
        .filter((tx) => tx.clinicId === clinicId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 50);
    }

    const res = await db.query<BillingTransaction>(
      `SELECT
        id,
        clinic_id AS "clinicId",
        user_id AS "userId",
        provider,
        provider_preference_id AS "providerPreferenceId",
        provider_payment_id AS "providerPaymentId",
        plan,
        amount_brl::float AS "amountBrl",
        status,
        raw_status AS "rawStatus",
        paid_at AS "paidAt",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
       FROM billing_transactions
       WHERE clinic_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [clinicId],
    );
    return res.rows;
  }

  /**
   * Cria uma preferência de pagamento (Pix, Cartão de Crédito/Débito e Boleto) no Checkout Pro do Mercado Pago.
   */
  public async createCheckoutPreference(input: {
    userId: string;
    userEmail: string;
    plan: string;
  }): Promise<{
    transactionId: string;
    preferenceId: string;
    checkoutUrl: string;
    sandboxUrl?: string;
    plan: PaidClinicPlan;
    amountBrl: number;
    currency: 'BRL';
  }> {
    const normalizedPlan = String(input.plan || '').trim().toUpperCase();
    if (!isPaidPlan(normalizedPlan)) {
      throw new BillingError(
        'Selecione um plano pago válido (BASIC, PLUS ou PREMIUM) para gerar o checkout.',
        400,
        'INVALID_PLAN',
      );
    }

    if (!this.isConfigured()) {
      throw new BillingError(
        'Integração com Mercado Pago não configurada. Defina MERCADOPAGO_ACCESS_TOKEN no ambiente do backend.',
        503,
        'BILLING_NOT_CONFIGURED',
      );
    }

    const snapshot = await subscriptionService.getSnapshot(input.userId);
    const amountBrl = PLAN_PRICING_BRL[normalizedPlan];
    const transactionId = crypto.randomUUID();
    const nowIso = new Date().toISOString();

    await this.saveTransaction({
      id: transactionId,
      clinicId: snapshot.clinicId,
      userId: input.userId,
      provider: 'MERCADO_PAGO',
      plan: normalizedPlan,
      amountBrl,
      status: 'PENDING',
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    const externalReference = `${snapshot.clinicId}|${input.userId}|${normalizedPlan}|${transactionId}`;
    const payload: Record<string, unknown> = {
      items: [
        {
          id: `vetcare-${normalizedPlan.toLowerCase()}`,
          title: `VetCare — Plano ${normalizedPlan} (Mensal)`,
          description: `Assinatura mensal VetCare para ${snapshot.clinicName}`,
          quantity: 1,
          currency_id: 'BRL',
          unit_price: amountBrl,
        },
      ],
      payer: {
        email: input.userEmail,
      },
      external_reference: externalReference,
      statement_descriptor: 'VETCARE',
      back_urls: {
        success: env.billingSuccessUrl,
        pending: env.billingPendingUrl,
        failure: env.billingFailureUrl,
      },
      auto_return: 'approved',
    };

    if (env.mercadoPagoNotificationUrl) {
      payload.notification_url = env.mercadoPagoNotificationUrl;
    }

    const response = await fetch(`${env.mercadoPagoApiBaseUrl}/checkout/preferences`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.mercadoPagoAccessToken}`,
        'X-Idempotency-Key': transactionId,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      await response.text().catch(() => '');
      await this.updateTransactionRecord(transactionId, {
        status: 'CANCELED',
        rawStatus: `http_${response.status}`,
      });
      throw new BillingError(
        `Falha ao criar preferência no Mercado Pago (HTTP ${response.status}).`,
        502,
        'MERCADOPAGO_UPSTREAM_ERROR',
      );
    }

    const data = (await response.json()) as {
      id: string;
      init_point?: string;
      sandbox_init_point?: string;
    };

    await this.updateTransactionRecord(transactionId, {
      providerPreferenceId: data.id,
    });

    const checkoutUrl = env.mercadoPagoSandbox
      ? data.sandbox_init_point || data.init_point || ''
      : data.init_point || data.sandbox_init_point || '';

    return {
      transactionId,
      preferenceId: data.id,
      checkoutUrl,
      sandboxUrl: data.sandbox_init_point,
      plan: normalizedPlan,
      amountBrl,
      currency: 'BRL',
    };
  }

  /**
   * Processa notificações de webhook do Mercado Pago com validação HMAC-SHA256,
   * reconsulta obrigatória na API oficial e ativação idempotente da assinatura.
   */
  public async processWebhookNotification(input: {
    topic?: string;
    dataId?: string;
    requestId?: string;
    signatureHeader?: string;
  }): Promise<{
    handled: boolean;
    ignored?: boolean;
    duplicated?: boolean;
    status?: BillingTransactionStatus;
    plan?: PaidClinicPlan;
    clinicId?: string;
  }> {
    if (env.isProduction && !env.mercadoPagoWebhookSecret) {
      throw new BillingError(
        'MERCADOPAGO_WEBHOOK_SECRET não configurada em produção.',
        503,
        'WEBHOOK_SECRET_MISSING',
      );
    }

    if (env.mercadoPagoWebhookSecret) {
      const valid = verifyMercadoPagoWebhookSignature({
        dataId: input.dataId,
        requestId: input.requestId,
        signatureHeader: input.signatureHeader,
        secret: env.mercadoPagoWebhookSecret,
      });
      if (!valid) {
        throw new BillingError('Assinatura do webhook inválida.', 401, 'INVALID_WEBHOOK_SIGNATURE');
      }
    }

    const normalizedTopic = String(input.topic || '').toLowerCase();
    if (normalizedTopic && normalizedTopic !== 'payment' && normalizedTopic !== 'payment.created' && normalizedTopic !== 'payment.updated') {
      return { handled: false, ignored: true };
    }

    const paymentId = String(input.dataId || '').trim();
    if (!paymentId) {
      return { handled: false, ignored: true };
    }

    if (!this.isConfigured()) {
      throw new BillingError(
        'MERCADOPAGO_ACCESS_TOKEN não configurada para consultar pagamento.',
        503,
        'BILLING_NOT_CONFIGURED',
      );
    }

    // Reconsulta obrigatória na API oficial (nunca confiar apenas no corpo do webhook)
    const paymentRes = await fetch(`${env.mercadoPagoApiBaseUrl}/v1/payments/${encodeURIComponent(paymentId)}`, {
      headers: {
        Authorization: `Bearer ${env.mercadoPagoAccessToken}`,
      },
    });

    if (!paymentRes.ok) {
      throw new BillingError(
        `Falha ao consultar pagamento ${paymentId} no Mercado Pago (HTTP ${paymentRes.status}).`,
        502,
        'MERCADOPAGO_PAYMENT_LOOKUP_FAILED',
      );
    }

    const payment = (await paymentRes.json()) as MercadoPagoPaymentResponse;
    const parsedRef = parseExternalReference(payment.external_reference);
    if (!parsedRef) {
      return { handled: false, ignored: true };
    }

    const nextStatus = this.mapPaymentStatus(payment.status || '');
    const expectedAmount = PLAN_PRICING_BRL[parsedRef.plan];
    const paidAmount = Number(payment.transaction_amount ?? 0);

    // Idempotência: se o mesmo pagamento já foi gravado com o mesmo status final, ignora reentrega
    const existingByPayment = await this.findTransactionByPaymentId(paymentId);
    if (existingByPayment && existingByPayment.status === nextStatus) {
      return {
        handled: true,
        duplicated: true,
        status: nextStatus,
        plan: parsedRef.plan,
        clinicId: parsedRef.clinicId,
      };
    }

    if (nextStatus === 'APPROVED' && paidAmount + AMOUNT_TOLERANCE_BRL < expectedAmount) {
      throw new BillingError(
        `Valor pago (R$ ${paidAmount.toFixed(2)}) inferior ao valor esperado do plano ${parsedRef.plan} (R$ ${expectedAmount.toFixed(2)}).`,
        400,
        'PAYMENT_AMOUNT_MISMATCH',
      );
    }

    const existingById = await this.findTransactionById(parsedRef.transactionId);
    if (existingById) {
      await this.updateTransactionRecord(existingById.id, {
        providerPaymentId: paymentId,
        status: nextStatus,
        rawStatus: payment.status,
        paidAt: nextStatus === 'APPROVED' ? payment.date_approved || new Date().toISOString() : null,
      });
    } else {
      await this.saveTransaction({
        id: parsedRef.transactionId,
        clinicId: parsedRef.clinicId,
        userId: parsedRef.userId,
        provider: 'MERCADO_PAGO',
        providerPaymentId: paymentId,
        plan: parsedRef.plan,
        amountBrl: paidAmount || expectedAmount,
        status: nextStatus,
        rawStatus: payment.status,
        paidAt: nextStatus === 'APPROVED' ? payment.date_approved || new Date().toISOString() : null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    if (nextStatus === 'APPROVED') {
      const periodEnd = new Date(Date.now() + SUBSCRIPTION_DURATION_DAYS * 24 * 60 * 60 * 1000).toISOString();
      if (db.isAvailable()) {
        await db.query(
          `UPDATE clinic_subscriptions
           SET plan = $2,
               status = 'ACTIVE',
               current_period_end = $3,
               updated_at = NOW()
           WHERE clinic_id = $1`,
          [parsedRef.clinicId, parsedRef.plan, periodEnd],
        );
      } else {
        await subscriptionService.changePlan(parsedRef.userId, parsedRef.plan);
      }
      invalidateSubscriptionCache(parsedRef.userId);
    } else if (nextStatus === 'REFUNDED') {
      if (db.isAvailable()) {
        await db.query(
          `UPDATE clinic_subscriptions
           SET status = 'CANCELED',
               updated_at = NOW()
           WHERE clinic_id = $1`,
          [parsedRef.clinicId],
        );
      }
      invalidateSubscriptionCache(parsedRef.userId);
    }

    return {
      handled: true,
      status: nextStatus,
      plan: parsedRef.plan,
      clinicId: parsedRef.clinicId,
    };
  }
}

export const mercadoPagoService = new MercadoPagoService();
export function __resetInMemoryBillingForTests(): void {
  inMemoryTransactions.clear();
}
