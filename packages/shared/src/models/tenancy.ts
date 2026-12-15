/** Identidade global; permissões operacionais pertencem ao vínculo com a clínica. */
export type ClinicRole = 'OWNER' | 'ADMIN' | 'VETERINARIAN' | 'RECEPTIONIST';

export type ClinicPlan = 'FREE' | 'BASIC' | 'PLUS' | 'PREMIUM';

export type ClinicFeature =
  | 'PUBLIC_BOOKING'
  | 'CALENDAR_BASIC'
  | 'CREATE_CUSTOM_SERVICES'
  | 'VISUAL_STATUS_IDENTIFICATION'
  | 'ADVANCED_FILTERS'
  | 'MONTHLY_INDICATORS'
  | 'CLINIC_REMINDERS'
  | 'ADVANCED_REMINDERS'
  | 'XML_REPORTS'
  | 'CSV_REPORTS'
  | 'DETAILED_AUDIT_HISTORY'
  | 'WHATSAPP_SUPPORT'
  | 'PRIORITY_SUPPORT'
  | 'EARLY_ACCESS'
  | 'PREMIUM_FEEDBACK'
  | 'EXCLUSIVE_MATERIALS'
  | 'PREMIUM_BADGE';

export interface Clinic {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  phone: string;
  email?: string;
  address: string;
  city?: string;
  citySlug?: string;
  stateCode?: string;
  stateName?: string;
  description?: string;
  emergencyPhone?: string;
  isPublic?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicClinicCard {
  id: string;
  name: string;
  slug: string;
  phone: string;
  address: string;
  city: string;
  citySlug: string;
  stateCode: string;
  stateName: string;
  description?: string;
}

export interface PublicClinicService {
  id: string;
  name: string;
  description?: string;
  category: string;
  durationMinutes: number;
  price: number;
}

export interface PublicClinicProfile extends Clinic {
  city: string;
  citySlug: string;
  stateCode: string;
  stateName: string;
  isPublic: true;
  services: PublicClinicService[];
}

export interface ClinicMembership {
  clinicId: string;
  userId: string;
  role: ClinicRole;
  status: 'ACTIVE' | 'INVITED' | 'SUSPENDED';
  createdAt: string;
}

export interface ClinicSubscription {
  clinicId: string;
  plan: ClinicPlan;
  status: 'ACTIVE' | 'PAST_DUE' | 'CANCELED';
  currentPeriodEnd?: string;
}

export interface ClinicLimits {
  tutors: number;
  petsPerTutor: number;
  monthlyAppointments: number;
  veterinarians: number;
}

export interface ClinicUsage {
  tutors: number;
  maxPetsPerTutor: number;
  monthlyAppointments: number;
  veterinarians: number;
}

export interface ClinicEntitlements {
  plan: ClinicPlan;
  features: ReadonlySet<ClinicFeature>;
  limits: Readonly<ClinicLimits>;
}

export interface ReminderSettings {
  enabled: boolean;
  leadHours: 12 | 24 | 48;
  notifyEmail: boolean;
  notifyPanel: boolean;
}

export type EarlyAccessFlags = Record<string, boolean>;

export interface PlanCatalogItem {
  plan: ClinicPlan;
  name: string;
  tagline: string;
  badge?: string;
  limits: ClinicLimits;
  features: ClinicFeature[];
  highlights: string[];
}

export interface DowngradeLimitation {
  resource: keyof ClinicLimits | 'services';
  label: string;
  current: number;
  limit: number;
  message: string;
}

export interface SubscriptionSnapshot {
  clinicId: string;
  clinicName: string;
  plan: ClinicPlan;
  status: 'ACTIVE' | 'PAST_DUE' | 'CANCELED';
  limits: ClinicLimits;
  usage: ClinicUsage;
  features: ClinicFeature[];
  reminderSettings: ReminderSettings;
  earlyAccessFlags: EarlyAccessFlags;
  downgradeLimitations: DowngradeLimitation[];
  catalog: PlanCatalogItem[];
}

export type ClinicFeedbackCategory = 'SUGGESTION' | 'IMPROVEMENT' | 'BETA_TEST' | 'SURVEY';

export interface ClinicFeedbackItem {
  id: string;
  clinicId: string;
  userId: string;
  category: ClinicFeedbackCategory;
  title: string;
  message: string;
  rating?: number | null;
  status: 'RECEIVED' | 'IN_REVIEW' | 'PLANNED';
  createdAt: string;
}
