import type { PublicClinicCard, PublicClinicProfile } from '@vetcare/shared';
import { db } from '../database/db.js';

export class PublicClinicService {
  public async list(input: { stateCode?: string; citySlug?: string; limit?: number } = {}): Promise<PublicClinicCard[]> {
    if (!db.isAvailable()) return [];
    const params: unknown[] = [];
    let where = 'c.is_public = TRUE';
    if (input.stateCode) {
      params.push(input.stateCode.toUpperCase());
      where += ` AND LOWER(c.state_code) = LOWER($${params.length})`;
    }
    if (input.citySlug) {
      params.push(input.citySlug.toLowerCase());
      where += ` AND c.city_slug = $${params.length}`;
    }
    const limit = Math.min(Math.max(Math.floor(input.limit || 500), 1), 1000);
    params.push(limit);
    const result = await db.query<PublicClinicCard>(
      `SELECT c.id, c.name, c.slug, c.phone, c.address, c.city, c.city_slug AS "citySlug",
              c.state_code AS "stateCode", COALESCE(c.state_name, c.state_code) AS "stateName", c.description
       FROM clinics c WHERE ${where}
       ORDER BY c.name ASC LIMIT $${params.length}`,
      params,
    );
    return result.rows;
  }

  public async findByRoute(stateCode: string, citySlug: string, clinicSlug: string): Promise<PublicClinicProfile | null> {
    if (!db.isAvailable()) return null;
    const result = await db.query<PublicClinicProfile>(
      `SELECT c.id, c.name, c.slug, c.timezone, c.phone, c.email, c.address,
              c.city, c.city_slug AS "citySlug", c.state_code AS "stateCode",
              COALESCE(c.state_name, c.state_code) AS "stateName", c.description,
              c.emergency_phone AS "emergencyPhone", c.is_public AS "isPublic",
              c.created_at AS "createdAt", c.updated_at AS "updatedAt",
              COALESCE(
                json_agg(json_build_object(
                  'id', s.id, 'name', s.name, 'description', s.description,
                  'category', s.category, 'durationMinutes', s.duration_minutes,
                  'price', s.price
                ) ORDER BY s.name) FILTER (WHERE s.id IS NOT NULL), '[]'::json
              ) AS services
       FROM clinics c
       LEFT JOIN clinic_public_services cps ON cps.clinic_id = c.id
       LEFT JOIN clinic_services s ON s.id = cps.service_id AND s.is_active = TRUE
       WHERE c.is_public = TRUE
         AND LOWER(c.state_code) = LOWER($1)
         AND c.city_slug = $2
         AND c.slug = $3
       GROUP BY c.id
       LIMIT 1`,
      [stateCode, citySlug, clinicSlug],
    );
    return result.rows[0] || null;
  }
}

export const publicClinicService = new PublicClinicService();
