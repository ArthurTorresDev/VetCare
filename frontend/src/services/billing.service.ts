import type { ClinicPlan } from '@vetcare/shared';
import { API_URL } from '../config/constants';
import { apiFetch } from './auth.service';

export interface BillingPlanPrice {
  plan: ClinicPlan;
  amountBrl: number;
  currency: 'BRL';
  billingCycle: 'MONTHLY';
}

export interface BillingPricingResponse {
  provider: 'MERCADO_PAGO';
  configured: boolean;
  currency: 'BRL';
  plans: BillingPlanPrice[];
}

export interface BillingCheckoutResponse {
  transactionId: string;
  preferenceId: string;
  checkoutUrl: string;
  sandboxUrl?: string;
  plan: Exclude<ClinicPlan, 'FREE'>;
  amountBrl: number;
  currency: 'BRL';
}

export async function fetchBillingPricing(): Promise<BillingPricingResponse> {
  const res = await apiFetch(`${API_URL}/billing/plans`);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message || body?.error || 'Falha ao carregar planos de cobrança');
  }
  return res.json();
}

export async function createMercadoPagoCheckout(
  plan: Exclude<ClinicPlan, 'FREE'>,
): Promise<BillingCheckoutResponse> {
  const res = await apiFetch(`${API_URL}/billing/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plan }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message || body?.error || 'Falha ao iniciar checkout no Mercado Pago');
  }
  return res.json();
}
