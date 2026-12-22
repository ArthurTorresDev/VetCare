import crypto from 'node:crypto';
import { ClinicService, ServiceCategory } from '@vetcare/shared';
import { InMemoryStore } from '../models/in-memory.store.js';
import { db } from '../database/db.js';
import { initialServices } from '../seeds/data.seed.js';

function mapDbRowToService(row: any): ClinicService {
  return {
    id: String(row.id),
    userId: row.user_id ? String(row.user_id) : undefined,
    name: row.name || '',
    category: (row.category || 'CONSULTA') as ServiceCategory,
    durationMinutes: row.duration_minutes !== undefined && row.duration_minutes !== null ? Number(row.duration_minutes) : 0,
    price: Number(row.price) || 0,
    description: row.description || undefined,
    colorHex: row.color_hex || '#0284c7',
    isActive: row.is_active !== false,
    requiredProfessional: row.required_professional || undefined,
    requiredResource: row.required_resource || undefined,
    resourceBufferMinutes: Number(row.resource_buffer_minutes ?? 15),
    instructions: row.instructions || undefined,
  };
}

export class ServiceRepository {
  private store: InMemoryStore;
  private seededDb = false;

  constructor(store: InMemoryStore = InMemoryStore.getInstance()) {
    this.store = store;
  }

  private async ensureDefaultServicesSeeded(): Promise<void> {
    if (this.seededDb || !db.isAvailable()) return;
    // Preenche serviços base que ainda não existam, mesmo em bases já utilizadas.
    // ON CONFLICT preserva qualquer edição feita pela clínica.
    for (const srv of initialServices) {
      await db.query(
        `INSERT INTO clinic_services (
           id, user_id, name, category, duration_minutes, price, description,
           color_hex, is_active, required_professional, required_resource, instructions, resource_buffer_minutes
         ) VALUES ($1, NULL, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT (id) DO NOTHING`,
        [
          srv.id,
          srv.name,
          srv.category,
          srv.durationMinutes,
          srv.price,
          srv.description || null,
          srv.colorHex || '#0284c7',
          srv.isActive !== false,
          srv.requiredProfessional || null,
          srv.requiredResource || null,
          srv.instructions || null,
          srv.resourceBufferMinutes ?? 15,
        ],
      );
    }
    this.seededDb = true;
  }

  async findAll(onlyActive = false, userId?: string): Promise<ClinicService[]> {
    if (db.isAvailable()) {
      await this.ensureDefaultServicesSeeded();
      let sql = `
        SELECT id, user_id, name, category, duration_minutes, price, description,
               color_hex, is_active, required_professional, required_resource, instructions, resource_buffer_minutes
        FROM clinic_services
        WHERE 1=1
      `;
      const params: any[] = [];
      if (userId) {
        params.push(userId);
        sql += ` AND (user_id = $${params.length} OR user_id IS NULL)`;
      } else {
        return [];
      }
      if (onlyActive) {
        sql += ` AND is_active = TRUE`;
      }
      if (!userId) {
        return [];
      }
      sql += ` ORDER BY created_at ASC, name ASC`;
      const res = await db.query<any>(sql, params);
      const services = res.rows.map(mapDbRowToService);

      for (const srv of services) {
        const idx = this.store.services.findIndex((s) => s.id === srv.id);
        if (idx !== -1) this.store.services[idx] = srv;
        else this.store.services.push(srv);
      }
      return services;
    }

    let list = this.store.services;
    if (userId) {
      list = list.filter((s) => !s.userId || s.userId === userId);
    } else {
      return [];
    }
    if (onlyActive) {
      return list.filter((s) => s.isActive);
    }
    return list;
  }

  async findById(id: string, userId?: string): Promise<ClinicService | undefined> {
    if (db.isAvailable()) {
      await this.ensureDefaultServicesSeeded();
      let sql = `
        SELECT id, user_id, name, category, duration_minutes, price, description,
               color_hex, is_active, required_professional, required_resource, instructions, resource_buffer_minutes
        FROM clinic_services
        WHERE id = $1
      `;
      const params: any[] = [id];
      if (userId) {
        params.push(userId);
        sql += ` AND (user_id = $2 OR user_id IS NULL)`;
      } else {
        return undefined;
      }
      sql += ` LIMIT 1`;
      const res = await db.query<any>(sql, params);
      if (res.rows[0]) {
        return mapDbRowToService(res.rows[0]);
      }
      return undefined;
    }

    return this.store.services.find(
      (s) => s.id === id && (!userId || !s.userId || s.userId === userId),
    );
  }

  async create(serviceData: Omit<ClinicService, 'id'>, userId?: string): Promise<ClinicService> {
    const resourceBufferMinutes = serviceData.resourceBufferMinutes ?? 15;
    if (!Number.isInteger(resourceBufferMinutes) || resourceBufferMinutes < 0 || resourceBufferMinutes > 240) {
      throw Object.assign(new Error('O buffer do recurso deve ser um inteiro entre 0 e 240 minutos.'), { statusCode: 400 });
    }
    const newService: ClinicService = {
      id: `s_${crypto.randomUUID().slice(0, 8)}`,
      userId,
      name: serviceData.name.trim(),
      category: serviceData.category,
      durationMinutes: serviceData.durationMinutes,
      price: serviceData.price,
      colorHex: serviceData.colorHex || '#0284c7',
      description: serviceData.description?.trim(),
      isActive: serviceData.isActive ?? true,
      requiredProfessional: serviceData.requiredProfessional?.trim(),
      requiredResource: serviceData.requiredResource?.trim(),
      instructions: serviceData.instructions?.trim(),
      resourceBufferMinutes,
    };

    if (db.isAvailable()) {
      const res = await db.query<any>(
        `INSERT INTO clinic_services (
           id, user_id, name, category, duration_minutes, price, description,
           color_hex, is_active, required_professional, required_resource, instructions, resource_buffer_minutes
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         RETURNING id, user_id, name, category, duration_minutes, price, description,
                   color_hex, is_active, required_professional, required_resource, instructions, resource_buffer_minutes`,
        [
          newService.id,
          userId || null,
          newService.name,
          newService.category,
          newService.durationMinutes,
          newService.price,
          newService.description || null,
          newService.colorHex,
          newService.isActive,
          newService.requiredProfessional || null,
          newService.requiredResource || null,
          newService.instructions || null,
          newService.resourceBufferMinutes,
        ],
      );
      const saved = mapDbRowToService(res.rows[0]);
      this.store.services.push(saved);
      return saved;
    }

    this.store.services.push(newService);
    return newService;
  }

  async update(
    id: string,
    updates: Partial<ClinicService>,
    userId?: string,
  ): Promise<ClinicService | undefined> {
    if (updates.resourceBufferMinutes !== undefined &&
      (!Number.isInteger(updates.resourceBufferMinutes) || updates.resourceBufferMinutes < 0 || updates.resourceBufferMinutes > 240)) {
      throw Object.assign(new Error('O buffer do recurso deve ser um inteiro entre 0 e 240 minutos.'), { statusCode: 400 });
    }
    if (db.isAvailable()) {
      let sql = `
        UPDATE clinic_services
        SET name = COALESCE($2, name),
            category = COALESCE($3, category),
            duration_minutes = COALESCE($4, duration_minutes),
            price = COALESCE($5, price),
            description = COALESCE($6, description),
            color_hex = COALESCE($7, color_hex),
            is_active = COALESCE($8, is_active),
            required_professional = COALESCE($9, required_professional),
            required_resource = COALESCE($10, required_resource),
            instructions = COALESCE($11, instructions),
            resource_buffer_minutes = COALESCE($12, resource_buffer_minutes)
        WHERE id = $1
      `;
      const params: any[] = [
        id,
        updates.name ?? null,
        updates.category ?? null,
        updates.durationMinutes ?? null,
        updates.price ?? null,
        updates.description ?? null,
        updates.colorHex ?? null,
        updates.isActive ?? null,
        updates.requiredProfessional ?? null,
        updates.requiredResource ?? null,
        updates.instructions ?? null,
        updates.resourceBufferMinutes ?? null,
      ];
      if (userId) {
        params.push(userId);
        sql += ` AND (user_id = $${params.length} OR user_id IS NULL)`;
      } else {
        return undefined;
      }
      sql += ` RETURNING id, user_id, name, category, duration_minutes, price, description,
                         color_hex, is_active, required_professional, required_resource, instructions, resource_buffer_minutes`;
      const res = await db.query<any>(sql, params);
      if (!res.rows[0]) return undefined;
      const updated = mapDbRowToService(res.rows[0]);
      const idx = this.store.services.findIndex((s) => s.id === id);
      if (idx !== -1) this.store.services[idx] = updated;
      return updated;
    }

    const index = this.store.services.findIndex(
      (s) => s.id === id && (!userId || !s.userId || s.userId === userId),
    );
    if (index === -1) return undefined;

    this.store.services[index] = {
      ...this.store.services[index],
      ...updates,
    };
    return this.store.services[index];
  }

  async delete(id: string, userId?: string): Promise<boolean> {
    if (db.isAvailable()) {
      let sql = `DELETE FROM clinic_services WHERE id = $1`;
      const params: any[] = [id];
      if (userId) {
        params.push(userId);
        sql += ` AND user_id = $2`;
      } else {
        return false;
      }
      const res = await db.query(sql, params);
      const deleted = (res.rowCount ?? 0) > 0;
      if (deleted) {
        this.store.services = this.store.services.filter((s) => s.id !== id);
      }
      return deleted;
    }

    const initialLen = this.store.services.length;
    this.store.services = this.store.services.filter(
      (s) => !((!userId || s.userId === userId) && s.id === id),
    );
    return this.store.services.length < initialLen;
  }
}
