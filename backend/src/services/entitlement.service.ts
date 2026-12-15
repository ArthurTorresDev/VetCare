import type {
  ClinicEntitlements,
  ClinicFeature,
  ClinicLimits,
  ClinicPlan,
  ClinicUsage,
  DowngradeLimitation,
  PlanCatalogItem,
} from '@vetcare/shared';

const FREE_FEATURES: ClinicFeature[] = [
  'PUBLIC_BOOKING',
  'CALENDAR_BASIC',
];

const BASIC_FEATURES: ClinicFeature[] = [
  ...FREE_FEATURES,
  'CREATE_CUSTOM_SERVICES',
  'VISUAL_STATUS_IDENTIFICATION',
  'ADVANCED_FILTERS',
  'MONTHLY_INDICATORS',
  'CLINIC_REMINDERS',
];

const PLUS_FEATURES: ClinicFeature[] = [
  ...BASIC_FEATURES,
  'ADVANCED_REMINDERS',
  'XML_REPORTS',
  'CSV_REPORTS',
  'DETAILED_AUDIT_HISTORY',
  'WHATSAPP_SUPPORT',
];

const PREMIUM_FEATURES: ClinicFeature[] = [
  ...PLUS_FEATURES,
  'PRIORITY_SUPPORT',
  'EARLY_ACCESS',
  'PREMIUM_FEEDBACK',
  'EXCLUSIVE_MATERIALS',
  'PREMIUM_BADGE',
];

export const PLAN_ORDER: readonly ClinicPlan[] = ['FREE', 'BASIC', 'PLUS', 'PREMIUM'] as const;

/** Fonte única de limites e funcionalidades por plano. Alterações comerciais ficam aqui. */
export const PLAN_ENTITLEMENTS: Readonly<Record<ClinicPlan, ClinicEntitlements>> = {
  FREE: {
    plan: 'FREE',
    features: new Set<ClinicFeature>(FREE_FEATURES),
    limits: {
      tutors: 15,
      petsPerTutor: 2,
      monthlyAppointments: 30,
      veterinarians: 3,
    },
  },
  BASIC: {
    plan: 'BASIC',
    features: new Set<ClinicFeature>(BASIC_FEATURES),
    limits: {
      tutors: 50,
      petsPerTutor: 3,
      monthlyAppointments: 60,
      veterinarians: 10,
    },
  },
  PLUS: {
    plan: 'PLUS',
    features: new Set<ClinicFeature>(PLUS_FEATURES),
    limits: {
      tutors: 75,
      petsPerTutor: 5,
      monthlyAppointments: 90,
      veterinarians: 25,
    },
  },
  PREMIUM: {
    plan: 'PREMIUM',
    features: new Set<ClinicFeature>(PREMIUM_FEATURES),
    limits: {
      tutors: Number.POSITIVE_INFINITY,
      petsPerTutor: 10,
      monthlyAppointments: Number.POSITIVE_INFINITY,
      veterinarians: 50,
    },
  },
};

export const PLAN_CATALOG: readonly PlanCatalogItem[] = [
  {
    plan: 'FREE',
    name: 'Free',
    tagline: 'Essencial para conhecer o sistema e organizar os primeiros atendimentos.',
    limits: PLAN_ENTITLEMENTS.FREE.limits,
    features: FREE_FEATURES,
    highlights: [
      'Calendário diário, semanal e mensal',
      'Até 15 tutores, 2 pets por tutor e 3 veterinários',
      'Até 30 agendamentos por mês',
      'Edição dos serviços pré-cadastrados do sistema',
      'Indicadores básicos e histórico essencial',
    ],
  },
  {
    plan: 'BASIC',
    name: 'Básico',
    tagline: 'Maior capacidade de cadastro, autonomia operacional e controle mensal.',
    badge: 'Crescimento',
    limits: PLAN_ENTITLEMENTS.BASIC.limits,
    features: BASIC_FEATURES,
    highlights: [
      'Tudo do Free com capacidade ampliada',
      'Até 50 tutores, 3 pets por tutor e 10 veterinários',
      'Até 60 agendamentos por mês',
      'Criação, edição e exclusão de serviços personalizados',
      'Filtros avançados, cores por serviço e indicadores mensais',
      'Lembretes internos básicos para a equipe',
    ],
  },
  {
    plan: 'PLUS',
    name: 'Plus',
    tagline: 'Organização avançada, relatórios exportáveis e suporte via WhatsApp.',
    badge: 'Mais completo',
    limits: PLAN_ENTITLEMENTS.PLUS.limits,
    features: PLUS_FEATURES,
    highlights: [
      'Tudo do Básico',
      'Até 75 tutores, 5 pets por tutor e 25 veterinários',
      'Até 90 agendamentos por mês',
      'Exportação de relatórios em XML e CSV com filtros e colunas',
      'Histórico detalhado de alterações nos compromissos',
      'Resumo mensal completo e lembretes configuráveis',
      'Aba dedicada de suporte via WhatsApp',
    ],
  },
  {
    plan: 'PREMIUM',
    name: 'Premium',
    tagline: 'Experiência exclusiva, atendimento prioritário e voz ativa na evolução do produto.',
    badge: 'Exclusivo',
    limits: PLAN_ENTITLEMENTS.PREMIUM.limits,
    features: PREMIUM_FEATURES,
    highlights: [
      'Tudo do Plus',
      'Tutores e agendamentos mensais ilimitados',
      'Até 10 pets por tutor e 50 veterinários',
      'Acesso antecipado a novos recursos via feature flags',
      'Atendimento prioritário no suporte',
      'Canal direto de sugestões, materiais exclusivos e selo Premium',
    ],
  },
];

export type EntitlementDecision =
  | { allowed: true }
  | {
    allowed: false;
    code: 'FEATURE_NOT_INCLUDED' | 'QUOTA_EXCEEDED';
    plan: ClinicPlan;
    requiredPlan?: ClinicPlan;
    key: string;
    limit?: number;
    current?: number;
  };

export class EntitlementService {
  public get(plan: ClinicPlan): ClinicEntitlements {
    return PLAN_ENTITLEMENTS[plan] ?? PLAN_ENTITLEMENTS.FREE;
  }

  public getCatalog(): PlanCatalogItem[] {
    return PLAN_CATALOG.map((item) => ({
      ...item,
      limits: { ...item.limits },
      features: [...item.features],
      highlights: [...item.highlights],
    }));
  }

  public getRequiredPlanForFeature(feature: ClinicFeature): ClinicPlan {
    for (const plan of PLAN_ORDER) {
      if (this.get(plan).features.has(feature)) {
        return plan;
      }
    }
    return 'PREMIUM';
  }

  public checkFeature(plan: ClinicPlan, feature: ClinicFeature): EntitlementDecision {
    if (this.get(plan).features.has(feature)) {
      return { allowed: true };
    }
    return {
      allowed: false,
      code: 'FEATURE_NOT_INCLUDED',
      plan,
      requiredPlan: this.getRequiredPlanForFeature(feature),
      key: feature,
    };
  }

  public checkQuota(
    plan: ClinicPlan,
    key: keyof ClinicLimits,
    current: number,
    increment = 1,
  ): EntitlementDecision {
    const limit = this.get(plan).limits[key];
    if (current + increment <= limit) {
      return { allowed: true };
    }
    return {
      allowed: false,
      code: 'QUOTA_EXCEEDED',
      plan,
      requiredPlan: plan === 'FREE' ? 'BASIC' : plan === 'BASIC' ? 'PLUS' : plan === 'PLUS' ? 'PREMIUM' : undefined,
      key,
      limit,
      current,
    };
  }

  public getDowngradeLimitations(plan: ClinicPlan, usage: ClinicUsage): DowngradeLimitation[] {
    const limits = this.get(plan).limits;
    const limitations: DowngradeLimitation[] = [];

    if (usage.tutors > limits.tutors) {
      limitations.push({
        resource: 'tutors',
        label: 'Tutores cadastrados',
        current: usage.tutors,
        limit: limits.tutors,
        message: `Você possui ${usage.tutors} tutores cadastrados (limite do plano ${plan}: ${limits.tutors}). Seus dados foram preservados, mas novos cadastros estão bloqueados até adequação ou upgrade.`,
      });
    }

    if (usage.maxPetsPerTutor > limits.petsPerTutor) {
      limitations.push({
        resource: 'petsPerTutor',
        label: 'Pets por tutor',
        current: usage.maxPetsPerTutor,
        limit: limits.petsPerTutor,
        message: `Há tutores com até ${usage.maxPetsPerTutor} pets (limite do plano ${plan}: ${limits.petsPerTutor} por tutor). Os pets existentes permanecem acessíveis.`,
      });
    }

    if (usage.monthlyAppointments > limits.monthlyAppointments) {
      limitations.push({
        resource: 'monthlyAppointments',
        label: 'Agendamentos no mês',
        current: usage.monthlyAppointments,
        limit: limits.monthlyAppointments,
        message: `Você já possui ${usage.monthlyAppointments} agendamentos neste mês (limite do plano ${plan}: ${limits.monthlyAppointments}). Novos agendamentos no mês estão pausados.`,
      });
    }

    if (usage.veterinarians > limits.veterinarians) {
      limitations.push({
        resource: 'veterinarians',
        label: 'Veterinários',
        current: usage.veterinarians,
        limit: limits.veterinarians,
        message: `Você possui ${usage.veterinarians} veterinários cadastrados (limite do plano ${plan}: ${limits.veterinarians}). Novos cadastros estão bloqueados.`,
      });
    }

    return limitations;
  }
}

export const entitlementService = new EntitlementService();
