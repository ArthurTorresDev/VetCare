import crypto from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../config/env.js';
import {
  __resetInMemoryBillingForTests,
  mercadoPagoService,
  PLAN_PRICING_BRL,
  verifyMercadoPagoWebhookSignature,
} from './mercadopago.service.js';
import { subscriptionService } from './subscription.service.js';

function signWebhook(dataId: string, requestId: string, ts: string, secret: string): string {
  const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`;
  const v1 = crypto.createHmac('sha256', secret).update(manifest).digest('hex');
  return `ts=${ts},v1=${v1}`;
}

describe('MercadoPagoService — Segurança, Checkout e Idempotência', () => {
  beforeEach(() => {
    __resetInMemoryBillingForTests();
    vi.restoreAllMocks();
    env.mercadoPagoAccessToken = 'TEST-ACCESS-TOKEN';
    env.mercadoPagoWebhookSecret = 'test-webhook-secret-32chars-minimum';
    env.mercadoPagoSandbox = true;
  });

  it('valida assinatura HMAC-SHA256 oficial e rejeita payloads adulterados', () => {
    const sig = signWebhook('123456', 'req-1', '1734750000', 'my-secret');
    expect(
      verifyMercadoPagoWebhookSignature({
        dataId: '123456',
        requestId: 'req-1',
        signatureHeader: sig,
        secret: 'my-secret',
      }),
    ).toBe(true);

    expect(
      verifyMercadoPagoWebhookSignature({
        dataId: '999999',
        requestId: 'req-1',
        signatureHeader: sig,
        secret: 'my-secret',
      }),
    ).toBe(false);

    expect(
      verifyMercadoPagoWebhookSignature({
        dataId: '123456',
        requestId: 'req-1',
        signatureHeader: 'ts=1734750000,v1=invalid',
        secret: 'my-secret',
      }),
    ).toBe(false);
  });

  it('cria preferência de checkout no Mercado Pago e salva transação PENDING', async () => {
    const mockProdUrl = 'prod-checkout-pref-abc-123';
    const mockSandboxUrl = 'sandbox-checkout-pref-abc-123';
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: 'pref-abc-123',
          init_point: mockProdUrl,
          sandbox_init_point: mockSandboxUrl,
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const checkout = await mercadoPagoService.createCheckoutPreference({
      userId: 'user-billing-1',
      userEmail: 'dono@clinica.com.br',
      plan: 'PLUS',
    });

    expect(checkout.preferenceId).toBe('pref-abc-123');
    expect(checkout.plan).toBe('PLUS');
    expect(checkout.amountBrl).toBe(PLAN_PRICING_BRL.PLUS);
    expect(checkout.checkoutUrl).toBe(mockSandboxUrl);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const snapshot = await subscriptionService.getSnapshot('user-billing-1');
    const txs = await mercadoPagoService.listTransactions(snapshot.clinicId);
    expect(txs).toHaveLength(1);
    expect(txs[0].status).toBe('PENDING');
    expect(txs[0].providerPreferenceId).toBe('pref-abc-123');
  });

  it('ativa plano após webhook aprovado e deduplica reentregas (idempotência)', async () => {
    const userId = 'user-billing-2';
    const snapshotBefore = await subscriptionService.getSnapshot(userId);
    await subscriptionService.changePlan(userId, 'FREE');

    const txId = crypto.randomUUID();
    const paymentId = 'pay-approved-777';
    const sig = signWebhook(paymentId, 'req-777', '1734750100', env.mercadoPagoWebhookSecret);

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      new Response(
        JSON.stringify({
          id: paymentId,
          status: 'approved',
          transaction_amount: PLAN_PRICING_BRL.BASIC,
          currency_id: 'BRL',
          external_reference: `${snapshotBefore.clinicId}|${userId}|BASIC|${txId}`,
          date_approved: '2026-12-21T03:00:00.000Z',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const first = await mercadoPagoService.processWebhookNotification({
      topic: 'payment',
      dataId: paymentId,
      requestId: 'req-777',
      signatureHeader: sig,
    });
    expect(first.handled).toBe(true);
    expect(first.duplicated).toBeUndefined();
    expect(first.status).toBe('APPROVED');
    expect(first.plan).toBe('BASIC');

    const snapshotAfter = await subscriptionService.getSnapshot(userId);
    expect(snapshotAfter.plan).toBe('BASIC');

    const second = await mercadoPagoService.processWebhookNotification({
      topic: 'payment',
      dataId: paymentId,
      requestId: 'req-777',
      signatureHeader: sig,
    });
    expect(second.handled).toBe(true);
    expect(second.duplicated).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('rejeita webhook com assinatura inválida antes de consultar a API', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    await expect(
      mercadoPagoService.processWebhookNotification({
        topic: 'payment',
        dataId: 'pay-999',
        requestId: 'req-999',
        signatureHeader: 'ts=1734750100,v1=deadbeef',
      }),
    ).rejects.toMatchObject({ statusCode: 401, code: 'INVALID_WEBHOOK_SIGNATURE' });

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('bloqueia ativação quando valor pago é inferior ao preço do plano', async () => {
    const userId = 'user-billing-3';
    const snapshot = await subscriptionService.getSnapshot(userId);
    const paymentId = 'pay-underpaid-1';
    const sig = signWebhook(paymentId, 'req-u1', '1734750200', env.mercadoPagoWebhookSecret);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: paymentId,
          status: 'approved',
          transaction_amount: 1.0,
          currency_id: 'BRL',
          external_reference: `${snapshot.clinicId}|${userId}|PREMIUM|${crypto.randomUUID()}`,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(
      mercadoPagoService.processWebhookNotification({
        topic: 'payment',
        dataId: paymentId,
        requestId: 'req-u1',
        signatureHeader: sig,
      }),
    ).rejects.toMatchObject({ statusCode: 400, code: 'PAYMENT_AMOUNT_MISMATCH' });
  });
});
