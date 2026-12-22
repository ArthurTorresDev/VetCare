import crypto from 'node:crypto';
import type { ClinicRoomResource, ClinicResourceStatus, ClinicResourceType } from '@vetcare/shared';
import { InMemoryStore } from '../models/in-memory.store.js';
import { db } from '../database/db.js';

function mapRow(row: any): ClinicRoomResource {
  return {
    id: String(row.id),
    userId: row.user_id ? String(row.user_id) : undefined,
    name: String(row.name),
    type: (row.type || 'SALA') as ClinicResourceType,
    officeName: row.office_name || undefined,
    description: row.description || undefined,
    capacity: row.capacity !== null && row.capacity !== undefined ? Number(row.capacity) : undefined,
    availableQuantity: Number(row.available_quantity ?? 1),
    status: (row.status || 'DISPONIVEL') as ClinicResourceStatus,
    notes: row.notes || undefined,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
  };
}

export class ClinicResourceRepository {
  private store: InMemoryStore;

  constructor(store = InMemoryStore.getInstance()) {
    this.store = store;
  }

  async findAll(userId?: string): Promise<ClinicRoomResource[]> {
    if (db.isAvailable()) {
      if (!userId) return [];
      const res = await db.query<any>(
        `SELECT id, user_id, name, type, office_name, description, capacity,
                available_quantity, status, notes, created_at, updated_at
         FROM clinic_resources
         WHERE user_id = $1
         ORDER BY name ASC`,
        [userId],
      );
      return res.rows.map(mapRow);
    }
    if (userId) {
      return this.store.clinicResources.filter((item) => item.userId === userId);
    }
    return [...this.store.clinicResources];
  }

  async findById(id: string, userId?: string): Promise<ClinicRoomResource | null> {
    if (db.isAvailable()) {
      if (!userId) return null;
      const res = await db.query<any>(
        `SELECT id, user_id, name, type, office_name, description, capacity,
                available_quantity, status, notes, created_at, updated_at
         FROM clinic_resources
         WHERE id = $1 AND user_id = $2
         LIMIT 1`,
        [id, userId],
      );
      return res.rows[0] ? mapRow(res.rows[0]) : null;
    }
    return (
      this.store.clinicResources.find(
        (item) => item.id === id && (!userId || item.userId === userId),
      ) || null
    );
  }

  async create(
    data: Omit<ClinicRoomResource, 'id' | 'createdAt' | 'updatedAt'>,
    userId?: string,
  ): Promise<ClinicRoomResource> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    if (db.isAvailable()) {
      const res = await db.query<any>(
        `INSERT INTO clinic_resources (
           id, user_id, name, type, office_name, description, capacity,
           available_quantity, status, notes, created_at, updated_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
         RETURNING id, user_id, name, type, office_name, description, capacity,
                   available_quantity, status, notes, created_at, updated_at`,
        [
          id,
          userId || null,
          data.name.trim(),
          data.type,
          data.officeName?.trim() || null,
          data.description?.trim() || null,
          data.capacity ?? null,
          data.availableQuantity ?? 1,
          data.status,
          data.notes?.trim() || null,
        ],
      );
      return mapRow(res.rows[0]);
    }

    const created: ClinicRoomResource = {
      id,
      userId,
      name: data.name.trim(),
      type: data.type,
      officeName: data.officeName?.trim() || undefined,
      description: data.description?.trim() || undefined,
      capacity: data.capacity,
      availableQuantity: data.availableQuantity ?? 1,
      status: data.status,
      notes: data.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };
    this.store.clinicResources.push(created);
    return created;
  }

  async update(
    id: string,
    data: Partial<Omit<ClinicRoomResource, 'id' | 'createdAt' | 'updatedAt'>>,
    userId?: string,
  ): Promise<ClinicRoomResource | null> {
    if (db.isAvailable()) {
      if (!userId) return null;
      const current = await this.findById(id, userId);
      if (!current) return null;

      const has = (key: string) => Object.prototype.hasOwnProperty.call(data, key);
      const res = await db.query<any>(
        `UPDATE clinic_resources
         SET name = $3,
             type = $4,
             office_name = $5,
             description = $6,
             capacity = $7,
             available_quantity = $8,
             status = $9,
             notes = $10,
             updated_at = NOW()
         WHERE id = $1 AND user_id = $2
         RETURNING id, user_id, name, type, office_name, description, capacity,
                   available_quantity, status, notes, created_at, updated_at`,
        [
          id,
          userId,
          has('name') && data.name ? data.name.trim() : current.name,
          has('type') && data.type ? data.type : current.type,
          has('officeName') ? data.officeName?.trim() || null : current.officeName || null,
          has('description') ? data.description?.trim() || null : current.description || null,
          has('capacity') ? data.capacity ?? null : current.capacity ?? null,
          has('availableQuantity') && data.availableQuantity !== undefined
            ? data.availableQuantity
            : current.availableQuantity,
          has('status') && data.status ? data.status : current.status,
          has('notes') ? data.notes?.trim() || null : current.notes || null,
        ],
      );
      return res.rows[0] ? mapRow(res.rows[0]) : null;
    }

    const index = this.store.clinicResources.findIndex(
      (item) => item.id === id && (!userId || item.userId === userId),
    );
    if (index === -1) return null;

    const current = this.store.clinicResources[index];
    const updated: ClinicRoomResource = {
      ...current,
      name: data.name ? data.name.trim() : current.name,
      type: data.type ?? current.type,
      officeName:
        data.officeName !== undefined ? data.officeName?.trim() || undefined : current.officeName,
      description:
        data.description !== undefined ? data.description?.trim() || undefined : current.description,
      capacity: data.capacity !== undefined ? data.capacity : current.capacity,
      availableQuantity:
        data.availableQuantity !== undefined ? data.availableQuantity : current.availableQuantity,
      status: data.status ?? current.status,
      notes: data.notes !== undefined ? data.notes?.trim() || undefined : current.notes,
      updatedAt: new Date().toISOString(),
    };
    this.store.clinicResources[index] = updated;
    return updated;
  }

  async delete(id: string, userId?: string): Promise<boolean> {
    if (db.isAvailable()) {
      if (!userId) return false;
      const res = await db.query(
        'DELETE FROM clinic_resources WHERE id = $1 AND user_id = $2 RETURNING id',
        [id, userId],
      );
      return (res.rowCount ?? 0) > 0;
    }

    const idx = this.store.clinicResources.findIndex(
      (item) => item.id === id && (!userId || item.userId === userId),
    );
    if (idx === -1) return false;
    this.store.clinicResources.splice(idx, 1);
    return true;
  }
}
