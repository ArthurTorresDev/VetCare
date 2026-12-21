import crypto from 'node:crypto';
import type { Response } from 'express';
import type {
  ClinicFeedbackCategory,
  ClinicFeedbackItem,
  ClinicFeature,
  ClinicLimits,
  ClinicPlan,
  ClinicUsage,
  EarlyAccessFlags,
  ReminderSettings,
  SubscriptionSnapshot,
} from '@vetcare/shared';
import { db } from '../database/db.js';
import { InMemoryStore } from '../models/in-memory.store.js';
import { entitlementService, PLAN_ORDER } from './entitlement.service.js';

const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: false,
  leadHours: 24,
  notifyEmail: false,
  notifyPanel: true,
};

const inMemorySubscriptions = new Map<
  string,
  {
    clinicId: string;
    clinicName: string;
    plan: ClinicPlan;
    status: 'ACTIVE' | 'PAST_DUE' | 'CANCELED';
    reminderSettings: ReminderSettings;
    earlyAccessFlags: EarlyAccessFlags;
  }
>();

const inMemoryFeedback: ClinicFeedbackItem[] = [];
const SUBSCRIPTION_CACHE_TTL_MS = 15_000;
const subscriptionCache = new Map<string, { value: ResolvedClinicSubscription; expiresAt: number }>();

export function invalidateSubscriptionCache(userId?: string): void {
  if (userId) {
    subscriptionCache.delete(userId);
  } else {
    subscriptionCache.clear();
  }
}

export class PlanRestrictionError extends Error {
  public readonly statusCode = 403;
  public readonly code: 'FEATURE_NOT_INCLUDED' | 'QUOTA_EXCEEDED';
  public readonly plan: ClinicPlan;
  public readonly requiredPlan?: ClinicPlan;
  public readonly resource?: string;
  public readonly limit?: number;
  public readonly current?: number;

  constructor(params: {
    message: string;
    code: 'FEATURE_NOT_INCLUDED' | 'QUOTA_EXCEEDED';
    plan: ClinicPlan;
    requiredPlan?: ClinicPlan;
    resource?: string;
    limit?: number;
    current?: number;
  }) {
    super(params.message);
    this.name = 'PlanRestrictionError';
    this.code = params.code;
    this.plan = params.plan;
    this.requiredPlan = params.requiredPlan;
    this.resource = params.resource;
    this.limit = params.limit;
    this.current = params.current;
  }
}

interface ResolvedClinicSubscription {
  clinicId: string;
  clinicName: string;
  plan: ClinicPlan;
  status: 'ACTIVE' | 'PAST_DUE' | 'CANCELED';
  reminderSettings: ReminderSettings;
  earlyAccessFlags: EarlyAccessFlags;
}

export class SubscriptionService {
  private async resolveSubscription(userId?: string): Promise<ResolvedClinicSubscription> {
    const effectiveUserId = userId || 'default-clinic';

    if (!db.isAvailable()) {
      let sub = inMemorySubscriptions.get(effectiveUserId);
      if (!sub) {
        sub = {
          clinicId: `clinic-${effectiveUserId}`,
          clinicName: 'Clínica VetCare',
          plan: 'FREE',
          status: 'ACTIVE',
          reminderSettings: { ...DEFAULT_REMINDER_SETTINGS },
          earlyAccessFlags: {},
        };
        inMemorySubscriptions.set(effectiveUserId, sub);
      }
      return sub;
    }

    if (!userId) {
      return {
        clinicId: 'default-clinic',
        clinicName: 'Clínica VetCare',
        plan: 'FREE',
        status: 'ACTIVE',
        reminderSettings: { ...DEFAULT_REMINDER_SETTINGS },
        earlyAccessFlags: {},
      };
    }

    const cached = subscriptionCache.get(userId);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    const existing = await db.query<{
      clinicId: string;
      clinicName: string;
      plan: string;
      status: 'ACTIVE' | 'PAST_DUE' | 'CANCELED';
      reminderSettings: ReminderSettings | null;
      earlyAccessFlags: EarlyAccessFlags | null;
    }>(
      `SELECT c.id AS "clinicId",
              c.name AS "clinicName",
              s.plan,
              s.status,
              s.reminder_settings AS "reminderSettings",
              s.early_access_flags AS "earlyAccessFlags"
       FROM clinic_memberships m
       JOIN clinics c ON c.id = m.clinic_id
       JOIN clinic_subscriptions s ON s.clinic_id = c.id
       WHERE m.user_id = $1 AND m.status = 'ACTIVE'
       ORDER BY m.created_at ASC
       LIMIT 1`,
      [userId],
    );

    if (existing.rows[0]) {
      const row = existing.rows[0];
      const normalizedPlan = (PLAN_ORDER.includes(row.plan as ClinicPlan)
        ? row.plan
        : 'FREE') as ClinicPlan;
      const resolved: ResolvedClinicSubscription = {
        clinicId: row.clinicId,
        clinicName: row.clinicName,
        plan: normalizedPlan,
        status: row.status,
        reminderSettings: {
          ...DEFAULT_REMINDER_SETTINGS,
          ...(row.reminderSettings || {}),
        },
        earlyAccessFlags: row.earlyAccessFlags || {},
      };
      subscriptionCache.set(userId, {
        value: resolved,
        expiresAt: Date.now() + SUBSCRIPTION_CACHE_TTL_MS,
      });
      return resolved;
    }

    // Provisiona clínica padrão no plano FREE para contas legadas sem vínculo explícito.
    return db.transaction(async (tx) => {
      const userRes = await tx.query<{ name: string; email: string }>(
        `SELECT name, email FROM users WHERE id = $1 LIMIT 1`,
        [userId],
      );
      const ownerName = userRes.rows[0]?.name || 'Minha Clínica';
      const clinicName = ownerName.toLowerCase().includes('clínica')
        ? ownerName
        : `Clínica ${ownerName}`;
      const slug = `clinica-${crypto.randomUUID().slice(0, 8)}`;

      const insertedClinic = await tx.query<{ id: string; name: string }>(
        `INSERT INTO clinics (name, slug, timezone, phone, email, address)
         VALUES ($1, $2, 'America/Sao_Paulo', '(00) 0000-0000', $3, 'Endereço principal')
         RETURNING id, name`,
        [clinicName, slug, userRes.rows[0]?.email || null],
      );
      const clinic = insertedClinic.rows[0];

      await tx.query(
        `INSERT INTO clinic_memberships (clinic_id, user_id, role, status)
         VALUES ($1, $2, 'OWNER', 'ACTIVE')
         ON CONFLICT (clinic_id, user_id) DO NOTHING`,
        [clinic.id, userId],
      );

      await tx.query(
        `INSERT INTO clinic_subscriptions (clinic_id, plan, status)
         VALUES ($1, 'FREE', 'ACTIVE')
         ON CONFLICT (clinic_id) DO NOTHING`,
        [clinic.id],
      );

      return {
        clinicId: clinic.id,
        clinicName: clinic.name,
        plan: 'FREE' as ClinicPlan,
        status: 'ACTIVE' as const,
        reminderSettings: { ...DEFAULT_REMINDER_SETTINGS },
        earlyAccessFlags: {},
      };
    });
  }

  public async getUsage(userId?: string): Promise<ClinicUsage> {
    if (!db.isAvailable()) {
      const store = InMemoryStore.getInstance();
      const tutorsList = userId
        ? store.clientes.filter((c) => !c.userId || c.userId === userId)
        : store.clientes;
      const petsList = userId
        ? store.pets.filter((p) => !p.userId || p.userId === userId)
        : store.pets;
      const vetsList = userId
        ? store.veterinarios.filter((v) => !v.userId || v.userId === userId)
        : store.veterinarios;

      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();

      const monthlyAppointments = store.appointments.filter((a) => {
        if (userId && a.userId && a.userId !== userId) return false;
        if (a.status === 'CANCELADO') return false;
        const start = new Date(a.startTime).getTime();
        return start >= monthStart && start < monthEnd;
      }).length;

      const petsByTutor = new Map<string, number>();
      for (const pet of petsList) {
        petsByTutor.set(pet.clientId, (petsByTutor.get(pet.clientId) || 0) + 1);
      }
      const maxPetsPerTutor = petsByTutor.size > 0 ? Math.max(...petsByTutor.values()) : 0;

      return {
        tutors: tutorsList.length,
        maxPetsPerTutor,
        monthlyAppointments,
        veterinarians: vetsList.length,
      };
    }

    const filterClause = userId ? `user_id = $1` : `TRUE`;
    const params = userId ? [userId] : [];

    const result = await db.query<{
      tutors: string;
      veterinarians: string;
      monthlyAppointments: string;
      maxPetsPerTutor: string;
    }>(
      `SELECT
        (SELECT COUNT(*)::int FROM cliente WHERE ${filterClause}) AS tutors,
        (SELECT COUNT(*)::int FROM veterinario WHERE ${filterClause}) AS veterinarians,
        (SELECT COUNT(*)::int FROM appointments
         WHERE ${filterClause}
           AND status <> 'CANCELADO'
           AND start_time >= date_trunc('month', NOW())
           AND start_time < date_trunc('month', NOW()) + interval '1 month') AS "monthlyAppointments",
        COALESCE((
          SELECT MAX(cnt)::int FROM (
            SELECT COUNT(*) AS cnt FROM pet WHERE ${filterClause} GROUP BY cliente_id
          ) sub
        ), 0) AS "maxPetsPerTutor"`,
      params,
    );

    const row = result.rows[0];
    return {
      tutors: Number(row?.tutors || 0),
      veterinarians: Number(row?.veterinarians || 0),
      monthlyAppointments: Number(row?.monthlyAppointments || 0),
      maxPetsPerTutor: Number(row?.maxPetsPerTutor || 0),
    };
  }

  public async getPetsCountForTutor(tutorId: string, userId?: string): Promise<number> {
    if (!db.isAvailable()) {
      return InMemoryStore.getInstance().pets.filter(
        (p) => p.clientId === tutorId && (!userId || !p.userId || p.userId === userId),
      ).length;
    }

    const sql = userId
      ? `SELECT COUNT(*)::int AS total FROM pet WHERE cliente_id::text = $1 AND user_id = $2`
      : `SELECT COUNT(*)::int AS total FROM pet WHERE cliente_id::text = $1`;
    const params = userId ? [tutorId, userId] : [tutorId];
    const res = await db.query<{ total: number }>(sql, params);
    return Number(res.rows[0]?.total || 0);
  }

  public async getSnapshot(userId?: string): Promise<SubscriptionSnapshot> {
    const sub = await this.resolveSubscription(userId);
    const usage = await this.getUsage(userId);
    const entitlements = entitlementService.get(sub.plan);

    return {
      clinicId: sub.clinicId,
      clinicName: sub.clinicName,
      plan: sub.plan,
      status: sub.status,
      limits: { ...entitlements.limits },
      usage,
      features: Array.from(entitlements.features),
      reminderSettings: sub.reminderSettings,
      earlyAccessFlags: sub.earlyAccessFlags,
      downgradeLimitations: entitlementService.getDowngradeLimitations(sub.plan, usage),
      catalog: entitlementService.getCatalog(),
    };
  }

  public async changePlan(userId: string, targetPlan: ClinicPlan): Promise<SubscriptionSnapshot> {
    if (!PLAN_ORDER.includes(targetPlan)) {
      throw Object.assign(new Error('Plano informado é inválido.'), { statusCode: 400 });
    }

    const sub = await this.resolveSubscription(userId);

    if (!db.isAvailable()) {
      inMemorySubscriptions.set(userId, { ...sub, plan: targetPlan, status: 'ACTIVE' });
      return this.getSnapshot(userId);
    }

    await db.query(
      `UPDATE clinic_subscriptions
       SET plan = $2, status = 'ACTIVE', updated_at = NOW()
       WHERE clinic_id = $1`,
      [sub.clinicId, targetPlan],
    );
    subscriptionCache.delete(userId);

    return this.getSnapshot(userId);
  }

  public async requireFeature(userId: string | undefined, feature: ClinicFeature, customMessage?: string): Promise<void> {
    const sub = await this.resolveSubscription(userId);
    const decision = entitlementService.checkFeature(sub.plan, feature);
    if (!decision.allowed) {
      throw new PlanRestrictionError({
        message:
          customMessage ||
          `Este recurso está disponível a partir do plano ${decision.requiredPlan}.`,
        code: 'FEATURE_NOT_INCLUDED',
        plan: sub.plan,
        requiredPlan: decision.requiredPlan,
        resource: feature,
      });
    }
  }

  private async getSingleQuotaCount(
    userId: string | undefined,
    key: keyof ClinicLimits,
    tutorId?: string,
  ): Promise<number> {
    if (key === 'petsPerTutor') {
      if (!tutorId) throw new Error('tutorId é obrigatório para validar cota de pets por tutor.');
      return this.getPetsCountForTutor(tutorId, userId);
    }
    if (!db.isAvailable()) {
      const usage = await this.getUsage(userId);
      return usage[key];
    }

    const filterClause = userId ? `user_id = $1` : `TRUE`;
    const params = userId ? [userId] : [];
    const tableSql =
      key === 'tutors'
        ? `SELECT COUNT(*)::int AS total FROM cliente WHERE ${filterClause}`
        : key === 'veterinarians'
          ? `SELECT COUNT(*)::int AS total FROM veterinario WHERE ${filterClause}`
          : `SELECT COUNT(*)::int AS total FROM appointments WHERE ${filterClause} AND status <> 'CANCELADO' AND start_time >= date_trunc('month', NOW()) AND start_time < date_trunc('month', NOW()) + interval '1 month'`;

    const res = await db.query<{ total: number }>(tableSql, params);
    return Number(res.rows[0]?.total || 0);
  }

  public async requireQuota(
    userId: string | undefined,
    key: keyof ClinicLimits,
    options?: { tutorId?: string; customMessage?: string },
  ): Promise<void> {
    const [sub, current] = await Promise.all([
      this.resolveSubscription(userId),
      this.getSingleQuotaCount(userId, key, options?.tutorId),
    ]);

    const decision = entitlementService.checkQuota(sub.plan, key, current, 1);
    if (!decision.allowed) {
      const labels: Record<keyof ClinicLimits, string> = {
        tutors: 'tutores cadastrados',
        petsPerTutor: 'pets por tutor',
        monthlyAppointments: 'agendamentos neste mês',
        veterinarians: 'veterinários cadastrados',
      };
      throw new PlanRestrictionError({
        message:
          options?.customMessage ||
          `Limite de ${decision.limit} ${labels[key]} atingido no plano ${sub.plan}. Faça upgrade para ampliar sua capacidade.`,
        code: 'QUOTA_EXCEEDED',
        plan: sub.plan,
        requiredPlan: decision.requiredPlan,
        resource: key,
        limit: decision.limit,
        current: decision.current,
      });
    }
  }

  public async updateReminderSettings(
    userId: string,
    input: Partial<ReminderSettings>,
  ): Promise<ReminderSettings> {
    await this.requireFeature(
      userId,
      'CLINIC_REMINDERS',
      'Lembretes para a equipe estão disponíveis a partir do plano Básico.',
    );

    const sub = await this.resolveSubscription(userId);
    const canConfigureAdvanced = entitlementService.checkFeature(sub.plan, 'ADVANCED_REMINDERS').allowed;

    const nextSettings: ReminderSettings = {
      enabled: typeof input.enabled === 'boolean' ? input.enabled : sub.reminderSettings.enabled,
      leadHours:
        canConfigureAdvanced && (input.leadHours === 12 || input.leadHours === 24 || input.leadHours === 48)
          ? input.leadHours
          : sub.reminderSettings.leadHours,
      notifyEmail:
        canConfigureAdvanced && typeof input.notifyEmail === 'boolean'
          ? input.notifyEmail
          : sub.reminderSettings.notifyEmail,
      notifyPanel:
        typeof input.notifyPanel === 'boolean' ? input.notifyPanel : sub.reminderSettings.notifyPanel,
    };

    if (!db.isAvailable()) {
      inMemorySubscriptions.set(userId, { ...sub, reminderSettings: nextSettings });
      return nextSettings;
    }

    await db.query(
      `UPDATE clinic_subscriptions
       SET reminder_settings = $2::jsonb, updated_at = NOW()
       WHERE clinic_id = $1`,
      [sub.clinicId, JSON.stringify(nextSettings)],
    );
    subscriptionCache.delete(userId);

    return nextSettings;
  }

  public async toggleEarlyAccessFlag(
    userId: string,
    flag: string,
    enabled: boolean,
  ): Promise<EarlyAccessFlags> {
    await this.requireFeature(
      userId,
      'EARLY_ACCESS',
      'O acesso antecipado a recursos experimentais é exclusivo do plano Premium.',
    );

    const sub = await this.resolveSubscription(userId);
    const nextFlags: EarlyAccessFlags = {
      ...sub.earlyAccessFlags,
      [flag.trim()]: Boolean(enabled),
    };

    if (!db.isAvailable()) {
      inMemorySubscriptions.set(userId, { ...sub, earlyAccessFlags: nextFlags });
      return nextFlags;
    }

    await db.query(
      `UPDATE clinic_subscriptions
       SET early_access_flags = $2::jsonb, updated_at = NOW()
       WHERE clinic_id = $1`,
      [sub.clinicId, JSON.stringify(nextFlags)],
    );
    subscriptionCache.delete(userId);

    return nextFlags;
  }

  public async listFeedback(userId: string): Promise<ClinicFeedbackItem[]> {
    await this.requireFeature(
      userId,
      'PREMIUM_FEEDBACK',
      'O canal direto de sugestões e pesquisas é exclusivo do plano Premium.',
    );

    const sub = await this.resolveSubscription(userId);

    if (!db.isAvailable()) {
      return inMemoryFeedback.filter((item) => item.clinicId === sub.clinicId);
    }

    const res = await db.query<ClinicFeedbackItem>(
      `SELECT id,
              clinic_id AS "clinicId",
              user_id AS "userId",
              category,
              title,
              message,
              rating,
              status,
              created_at AS "createdAt"
       FROM clinic_feedback
       WHERE clinic_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [sub.clinicId],
    );

    return res.rows;
  }

  public async submitFeedback(
    userId: string,
    input: { category?: ClinicFeedbackCategory; title: string; message: string; rating?: number },
  ): Promise<ClinicFeedbackItem> {
    await this.requireFeature(
      userId,
      'PREMIUM_FEEDBACK',
      'O canal direto de sugestões e pesquisas é exclusivo do plano Premium.',
    );

    const title = typeof input.title === 'string' ? input.title.trim() : '';
    const message = typeof input.message === 'string' ? input.message.trim() : '';
    if (title.length < 3 || message.length < 5) {
      throw Object.assign(new Error('Informe título e descrição válidos para enviar sua sugestão.'), {
        statusCode: 400,
      });
    }

    const category: ClinicFeedbackCategory =
      input.category && ['SUGGESTION', 'IMPROVEMENT', 'BETA_TEST', 'SURVEY'].includes(input.category)
        ? input.category
        : 'SUGGESTION';

    const rating =
      typeof input.rating === 'number' && input.rating >= 1 && input.rating <= 5
        ? Math.round(input.rating)
        : null;

    const sub = await this.resolveSubscription(userId);

    if (!db.isAvailable()) {
      const created: ClinicFeedbackItem = {
        id: crypto.randomUUID(),
        clinicId: sub.clinicId,
        userId,
        category,
        title,
        message,
        rating,
        status: 'RECEIVED',
        createdAt: new Date().toISOString(),
      };
      inMemoryFeedback.unshift(created);
      return created;
    }

    const res = await db.query<ClinicFeedbackItem>(
      `INSERT INTO clinic_feedback (clinic_id, user_id, category, title, message, rating)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id,
                 clinic_id AS "clinicId",
                 user_id AS "userId",
                 category,
                 title,
                 message,
                 rating,
                 status,
                 created_at AS "createdAt"`,
      [sub.clinicId, userId, category, title, message, rating],
    );

    return res.rows[0];
  }
}

export const subscriptionService = new SubscriptionService();

export function sendPlanRestrictionIfApplicable(res: Response, err: unknown): boolean {
  if (err instanceof PlanRestrictionError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      plan: err.plan,
      requiredPlan: err.requiredPlan,
      resource: err.resource,
      limit: err.limit,
      current: err.current,
    });
    return true;
  }
  return false;
}
