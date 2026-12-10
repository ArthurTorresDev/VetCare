import type {
  ClinicEntitlements,
  ClinicFeature,
  ClinicPlan,
  ClinicUsage,
} from '@vetcare/shared';

/** Fonte única de limites e funcionalidades por plano. Alterações comerciais ficam aqui. */
export const PLAN_ENTITLEMENTS: Readonly<Record<ClinicPlan, ClinicEntitlements>> = {
  FREE: {
    plan: 'FREE',
    features: new Set<ClinicFeature>(['PUBLIC_BOOKING']),
    limits: { professionals: 2, services: 10, monthlyAppointments: 100, locations: 1 },
  },
  PRO: {
    plan: 'PRO',
    features: new Set<ClinicFeature>([
      'PUBLIC_BOOKING',
      'MULTI_LOCATION',
      'WEBHOOKS',
      'ADVANCED_REPORTS',
      'CUSTOM_BRANDING',
    ]),
    limits: {
      professionals: Number.POSITIVE_INFINITY,
      services: Number.POSITIVE_INFINITY,
      monthlyAppointments: Number.POSITIVE_INFINITY,
      locations: Number.POSITIVE_INFINITY,
    },
  },
};

export type EntitlementDecision =
  | { allowed: true }
  | { allowed: false; code: 'FEATURE_NOT_INCLUDED' | 'QUOTA_EXCEEDED'; plan: ClinicPlan; key: string };

export class EntitlementService {
  public get(plan: ClinicPlan): ClinicEntitlements {
    return PLAN_ENTITLEMENTS[plan];
  }

  public checkFeature(plan: ClinicPlan, feature: ClinicFeature): EntitlementDecision {
    return this.get(plan).features.has(feature)
      ? { allowed: true }
      : { allowed: false, code: 'FEATURE_NOT_INCLUDED', plan, key: feature };
  }

  public checkQuota(
    plan: ClinicPlan,
    key: keyof ClinicUsage,
    current: number,
    increment = 1,
  ): EntitlementDecision {
    const limit = this.get(plan).limits[key];
    return current + increment <= limit
      ? { allowed: true }
      : { allowed: false, code: 'QUOTA_EXCEEDED', plan, key };
  }
}

export const entitlementService = new EntitlementService();
