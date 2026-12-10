import crypto from 'node:crypto';
import type { Clinic, ClinicMembership } from '@vetcare/shared';
import { db } from '../database/db.js';

export interface CreateClinicInput {
  name: string;
  phone: string;
  address: string;
  email?: string;
  timezone?: string;
  city?: string;
  stateCode?: string;
  stateName?: string;
}

export interface ClinicWorkspace {
  clinic: Clinic;
  membership: ClinicMembership;
  plan: 'FREE';
}

function makeSlug(name: string): string {
  const normalized = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
  return `${normalized || 'clinica'}-${crypto.randomUUID().slice(0, 8)}`;
}

function makeCitySlug(city: string): string {
  return city.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 120);
}

export class ClinicService {
  private ensureDbAvailable(): void {
    if (!db.isAvailable()) {
      throw Object.assign(
        new Error('Banco de dados PostgreSQL indisponível para operações de clínica.'),
        { statusCode: 503 },
      );
    }
  }

  public async createForOwner(userId: string, input: CreateClinicInput): Promise<ClinicWorkspace> {
    this.ensureDbAvailable();
    const name = typeof input?.name === 'string' ? input.name.trim() : '';
    const phone = typeof input?.phone === 'string' ? input.phone.trim() : '';
    const address = typeof input?.address === 'string' ? input.address.trim() : '';
    if (name.length < 2 || phone.length < 8 || address.length < 5) {
      throw Object.assign(new Error('Informe nome, telefone e endereço válidos para a clínica.'), { statusCode: 400 });
    }
    const city = typeof input.city === 'string' ? input.city.trim() : '';
    const stateCode = typeof input.stateCode === 'string' ? input.stateCode.trim().toUpperCase() : '';
    if ((city || stateCode) && (!city || !/^[A-Z]{2}$/.test(stateCode) || !makeCitySlug(city))) {
      throw Object.assign(new Error('Informe cidade e sigla do estado válidas.'), { statusCode: 400 });
    }

    return db.transaction(async (transaction) => {
      const inserted = await transaction.query<Clinic>(
        `INSERT INTO clinics (name, slug, timezone, phone, email, address, city, city_slug, state_code, state_name)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id, name, slug, timezone, phone, email, address, city,
                   city_slug AS "citySlug", state_code AS "stateCode", state_name AS "stateName",
                   description, emergency_phone AS "emergencyPhone", is_public AS "isPublic",
                   created_at AS "createdAt", updated_at AS "updatedAt"`,
        [
          name,
          makeSlug(name),
          typeof input.timezone === 'string' && input.timezone.trim() ? input.timezone.trim() : 'America/Sao_Paulo',
          phone,
          typeof input.email === 'string' && input.email.trim() ? input.email.trim().toLowerCase() : null,
          address,
          city || null,
          city ? makeCitySlug(city) : null,
          stateCode || null,
          typeof input.stateName === 'string' && input.stateName.trim() ? input.stateName.trim() : null,
        ],
      );
      const clinic = inserted.rows[0];
      await transaction.query(
        `INSERT INTO clinic_memberships (clinic_id, user_id, role, status) VALUES ($1, $2, 'OWNER', 'ACTIVE')`,
        [clinic.id, userId],
      );
      await transaction.query(
        `INSERT INTO clinic_subscriptions (clinic_id, plan, status) VALUES ($1, 'FREE', 'ACTIVE')`,
        [clinic.id],
      );
      return {
        clinic,
        membership: {
          clinicId: clinic.id, userId, role: 'OWNER', status: 'ACTIVE', createdAt: new Date().toISOString(),
        },
        plan: 'FREE',
      };
    });
  }

  public async listForUser(userId: string): Promise<ClinicWorkspace[]> {
    this.ensureDbAvailable();
    const result = await db.query<ClinicWorkspace>(
      `SELECT json_build_object(
                'id', c.id, 'name', c.name, 'slug', c.slug, 'timezone', c.timezone,
                'phone', c.phone, 'email', c.email, 'address', c.address,
                'city', c.city, 'citySlug', c.city_slug, 'stateCode', c.state_code, 'stateName', c.state_name,
                'description', c.description, 'emergencyPhone', c.emergency_phone, 'isPublic', c.is_public,
                'createdAt', c.created_at, 'updatedAt', c.updated_at
              ) AS clinic,
              json_build_object(
                'clinicId', m.clinic_id, 'userId', m.user_id,
                'role', m.role, 'status', m.status, 'createdAt', m.created_at
              ) AS membership,
              s.plan
       FROM clinic_memberships m
       JOIN clinics c ON c.id = m.clinic_id
       JOIN clinic_subscriptions s ON s.clinic_id = c.id
       WHERE m.user_id = $1 AND m.status = 'ACTIVE'
       ORDER BY m.created_at ASC`,
      [userId],
    );
    return result.rows;
  }

  public async updatePublicProfile(
    userId: string,
    clinicId: string,
    input: Partial<Clinic> & { publicServiceIds?: string[] },
  ): Promise<Clinic> {
    this.ensureDbAvailable();
    if (input.stateCode && !/^[a-z]{2}$/i.test(input.stateCode.trim())) {
      throw Object.assign(new Error('stateCode deve conter a sigla de dois caracteres do estado.'), { statusCode: 400 });
    }
    if (input.publicServiceIds && (!Array.isArray(input.publicServiceIds) || input.publicServiceIds.length > 100)) {
      throw Object.assign(new Error('Informe no máximo 100 serviços públicos.'), { statusCode: 400 });
    }

    return db.transaction(async (transaction) => {
    const existing = await transaction.query<{ city: string | null; stateCode: string | null; isPublic: boolean }>(
      `SELECT c.city, c.state_code AS "stateCode", c.is_public AS "isPublic"
       FROM clinics c WHERE c.id = $1 AND EXISTS (
         SELECT 1 FROM clinic_memberships m WHERE m.clinic_id = c.id AND m.user_id = $2
           AND m.status = 'ACTIVE' AND m.role IN ('OWNER', 'ADMIN')
       )`,
      [clinicId, userId],
    );
    if (!existing.rows[0]) {
      throw Object.assign(new Error('Clínica não encontrada ou permissão insuficiente.'), { statusCode: 404 });
    }
    const willBePublic = input.isPublic ?? existing.rows[0].isPublic;
    const effectiveCity = input.city?.trim() || existing.rows[0].city;
    const effectiveState = input.stateCode?.trim() || existing.rows[0].stateCode;
    if (willBePublic && (!effectiveCity || !effectiveState)) {
      throw Object.assign(new Error('Informe cidade e estado antes de publicar a página da clínica.'), { statusCode: 400 });
    }
    const trimmedCity = input.city?.trim() || null;
    const nextCitySlug = trimmedCity ? makeCitySlug(trimmedCity) || null : null;
    const result = await transaction.query<Clinic>(
      `UPDATE clinics c SET
         name = COALESCE($3, c.name),
         phone = COALESCE($4, c.phone),
         email = CASE WHEN $5::boolean THEN $6 ELSE c.email END,
         address = COALESCE($7, c.address),
         city = COALESCE($8, c.city),
         city_slug = COALESCE($9, c.city_slug),
         state_code = COALESCE($10, c.state_code),
         state_name = COALESCE($11, c.state_name),
         description = CASE WHEN $12::boolean THEN $13 ELSE c.description END,
         emergency_phone = CASE WHEN $14::boolean THEN $15 ELSE c.emergency_phone END,
         is_public = COALESCE($16, c.is_public),
         updated_at = NOW()
       WHERE c.id = $1
         AND EXISTS (
           SELECT 1 FROM clinic_memberships m
           WHERE m.clinic_id = c.id AND m.user_id = $2
             AND m.status = 'ACTIVE' AND m.role IN ('OWNER', 'ADMIN')
         )
       RETURNING c.id, c.name, c.slug, c.timezone, c.phone, c.email, c.address,
                 c.city, c.city_slug AS "citySlug", c.state_code AS "stateCode",
                 c.state_name AS "stateName", c.description, c.emergency_phone AS "emergencyPhone",
                 c.is_public AS "isPublic", c.created_at AS "createdAt", c.updated_at AS "updatedAt"`,
      [clinicId, userId, input.name?.trim() || null, input.phone?.trim() || null,
        input.email !== undefined, input.email?.trim().toLowerCase() || null, input.address?.trim() || null,
        trimmedCity, nextCitySlug,
        input.stateCode?.trim().toUpperCase() || null, input.stateName?.trim() || null,
        input.description !== undefined, input.description?.trim() || null,
        input.emergencyPhone !== undefined, input.emergencyPhone?.trim() || null,
        input.isPublic ?? null],
    );
    if (!result.rows[0]) {
      throw Object.assign(new Error('Clínica não encontrada ou permissão insuficiente.'), { statusCode: 404 });
    }
    if (input.publicServiceIds !== undefined) {
      const serviceIds = [...new Set(input.publicServiceIds.filter((id) => typeof id === 'string' && id.trim()).map((id) => id.trim()))];
      await transaction.query('DELETE FROM clinic_public_services WHERE clinic_id = $1', [clinicId]);
      if (serviceIds.length) {
        const linked = await transaction.query(
          `INSERT INTO clinic_public_services (clinic_id, service_id)
           SELECT $1, requested.service_id
           FROM unnest($2::varchar[]) AS requested(service_id)
           JOIN clinic_services s ON s.id = requested.service_id
           WHERE s.user_id IS NULL OR EXISTS (
             SELECT 1 FROM clinic_memberships m
             WHERE m.clinic_id = $1 AND m.user_id = s.user_id
               AND m.status = 'ACTIVE'
           )`,
          [clinicId, serviceIds],
        );
        if ((linked.rowCount || 0) !== serviceIds.length) {
          throw Object.assign(new Error('Um ou mais serviços não pertencem a esta clínica ou não existem.'), { statusCode: 400 });
        }
      }
    }
    return result.rows[0];
    });
  }
}

export const clinicService = new ClinicService();
