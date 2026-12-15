import { describe, expect, it } from 'vitest';
import { entitlementService } from './entitlement.service.js';

describe('EntitlementService - 4 Plan Tiers', () => {
  it('enforces exact limits for FREE plan', () => {
    const free = entitlementService.get('FREE');
    expect(free.limits).toEqual({
      tutors: 15,
      petsPerTutor: 2,
      monthlyAppointments: 30,
      veterinarians: 3,
    });
    expect(entitlementService.checkQuota('FREE', 'tutors', 14).allowed).toBe(true);
    expect(entitlementService.checkQuota('FREE', 'tutors', 15).allowed).toBe(false);
    expect(entitlementService.checkFeature('FREE', 'CREATE_CUSTOM_SERVICES').allowed).toBe(false);
    expect(entitlementService.checkFeature('FREE', 'XML_REPORTS').allowed).toBe(false);
  });

  it('enforces progressive features across BASIC, PLUS and PREMIUM', () => {
    expect(entitlementService.get('BASIC').limits).toEqual({
      tutors: 50,
      petsPerTutor: 3,
      monthlyAppointments: 60,
      veterinarians: 10,
    });
    expect(entitlementService.get('PLUS').limits).toEqual({
      tutors: 75,
      petsPerTutor: 5,
      monthlyAppointments: 90,
      veterinarians: 25,
    });
    expect(entitlementService.get('PREMIUM').limits).toEqual({
      tutors: Number.POSITIVE_INFINITY,
      petsPerTutor: 10,
      monthlyAppointments: Number.POSITIVE_INFINITY,
      veterinarians: 50,
    });

    expect(entitlementService.checkFeature('BASIC', 'CREATE_CUSTOM_SERVICES').allowed).toBe(true);
    expect(entitlementService.checkFeature('BASIC', 'MONTHLY_INDICATORS').allowed).toBe(true);
    expect(entitlementService.checkFeature('BASIC', 'XML_REPORTS').allowed).toBe(false);

    expect(entitlementService.checkFeature('PLUS', 'XML_REPORTS').allowed).toBe(true);
    expect(entitlementService.checkFeature('PLUS', 'CSV_REPORTS').allowed).toBe(true);
    expect(entitlementService.checkFeature('PLUS', 'WHATSAPP_SUPPORT').allowed).toBe(true);
    expect(entitlementService.checkFeature('PLUS', 'EARLY_ACCESS').allowed).toBe(false);

    expect(entitlementService.checkFeature('PREMIUM', 'EARLY_ACCESS').allowed).toBe(true);
    expect(entitlementService.checkFeature('PREMIUM', 'PRIORITY_SUPPORT').allowed).toBe(true);
    expect(entitlementService.checkFeature('PREMIUM', 'PREMIUM_FEEDBACK').allowed).toBe(true);
  });

  it('reports downgrade limitations without losing historical data', () => {
    const limitations = entitlementService.getDowngradeLimitations('FREE', {
      tutors: 32,
      maxPetsPerTutor: 3,
      monthlyAppointments: 45,
      veterinarians: 5,
    });

    expect(limitations).toHaveLength(4);
    expect(limitations.map((l) => l.resource)).toEqual([
      'tutors',
      'petsPerTutor',
      'monthlyAppointments',
      'veterinarians',
    ]);
  });
});
