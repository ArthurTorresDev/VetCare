import type { ClinicPlan } from '@vetcare/shared';
import { apiFetch } from './api.service';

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
  return apiFetch<BillingPricingResponse>('/billing/plans');
}

export async function createMercadoPagoCheckout(
  plan: Exclude<ClinicPlan, 'FREE'>,
): Promise<BillingCheckoutResponse> {
  return apiFetch<BillingCheckoutResponse>('/billing/checkout', {
    method: 'POST',
    body: JSON.stringify({ plan }),
  });
}
