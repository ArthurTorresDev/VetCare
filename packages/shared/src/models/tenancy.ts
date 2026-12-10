/** Identidade global; permissões operacionais pertencem ao vínculo com a clínica. */
export type ClinicRole = 'OWNER' | 'ADMIN' | 'VETERINARIAN' | 'RECEPTIONIST';

export type ClinicPlan = 'FREE' | 'PRO';

export type ClinicFeature =
  | 'PUBLIC_BOOKING'
  | 'MULTI_LOCATION'
  | 'WEBHOOKS'
  | 'ADVANCED_REPORTS'
  | 'CUSTOM_BRANDING';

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

export interface ClinicUsage {
  professionals: number;
  services: number;
  monthlyAppointments: number;
  locations: number;
}

export interface ClinicEntitlements {
  plan: ClinicPlan;
  features: ReadonlySet<ClinicFeature>;
  limits: Readonly<ClinicUsage>;
}
