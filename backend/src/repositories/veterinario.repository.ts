import crypto from 'node:crypto';
import { Veterinario } from '@vetcare/shared';
import { InMemoryStore } from '../models/in-memory.store.js';
import { db } from '../database/db.js';

export class VeterinarioRepository {
  private store: InMemoryStore;

  constructor(store = InMemoryStore.getInstance()) {
    this.store = store;
  }

  async findAll(userId?: string): Promise<Veterinario[]> {
    if (db.isAvailable()) {
      let sql = 'SELECT id, user_id AS "userId", nome, crmv, especialidade, telefone, email, criado_em AS "criadoEm" FROM veterinario';
      const params: unknown[] = [];
      if (userId) {
        params.push(userId);
        sql += ' WHERE user_id = $1';
      } else {
        return [];
      }
      sql += ' ORDER BY nome ASC';
      const res = await db.query<any>(sql, params);
      return res.rows;
    }
    if (userId) {
      return this.store.veterinarios.filter((v) => v.userId === userId);
    }
    return [...this.store.veterinarios];
  }

  async findById(id: string, userId?: string): Promise<Veterinario | null> {
    if (db.isAvailable()) {
      let sql = 'SELECT id, user_id AS "userId", nome, crmv, especialidade, telefone, email, criado_em AS "criadoEm" FROM veterinario WHERE id = $1';
      const params: unknown[] = [id];
      if (userId) {
        params.push(userId);
        sql += ' AND user_id = $2';
      } else {
        return null;
      }
      sql += ' LIMIT 1';
      const res = await db.query<any>(sql, params);
      return res.rows[0] || null;
    }
    return this.store.veterinarios.find((v) => v.id === id && (!userId || v.userId === userId)) || null;
  }

  async findByCrmv(crmv: string, userId?: string): Promise<Veterinario | null> {
    const norm = crmv.trim().toUpperCase();
    if (db.isAvailable()) {
      if (!userId) return null;
      const res = await db.query<any>(
        'SELECT id, nome, crmv, especialidade, telefone, email, criado_em AS "criadoEm" FROM veterinario WHERE UPPER(crmv) = $1 AND user_id = $2 LIMIT 1',
        [norm, userId],
      );
      return res.rows[0] || null;
    }
    return this.store.veterinarios.find((v) => (!userId || v.userId === userId) && v.crmv.toUpperCase() === norm) || null;
  }

  async findByEmail(email: string, userId?: string): Promise<Veterinario | null> {
    const normalizedEmail = email.trim().toLowerCase();
    if (db.isAvailable()) {
      if (!userId) return null;
      const res = await db.query<any>(
        'SELECT id, nome, crmv, especialidade, telefone, email, criado_em AS "criadoEm" FROM veterinario WHERE LOWER(email) = $1 AND user_id = $2 LIMIT 1',
        [normalizedEmail, userId],
      );
      return res.rows[0] || null;
    }
    return this.store.veterinarios.find((v) => (!userId || v.userId === userId) && v.email.toLowerCase() === normalizedEmail) || null;
  }

  async create(data: Omit<Veterinario, 'id' | 'criadoEm'>, userId?: string): Promise<Veterinario> {
    const now = new Date().toISOString();
    const id = crypto.randomUUID();

    if (db.isAvailable()) {
      const res = await db.query<any>(
        `INSERT INTO veterinario (id, user_id, nome, crmv, especialidade, telefone, email, criado_em)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
         RETURNING id, user_id AS "userId", nome, crmv, especialidade, telefone, email, criado_em AS "criadoEm"`,
        [
          id,
          userId || null,
          data.nome.trim(),
          data.crmv.trim().toUpperCase(),
          data.especialidade?.trim() || null,
          data.telefone || null,
          data.email.trim().toLowerCase(),
        ],
      );
      return res.rows[0];
    }

    const created: Veterinario = {
      id,
      userId,
      nome: data.nome.trim(),
      crmv: data.crmv.trim().toUpperCase(),
      especialidade: data.especialidade?.trim() || undefined,
      telefone: data.telefone,
      email: data.email.trim().toLowerCase(),
      criadoEm: now,
    };
    this.store.veterinarios.push(created);
    return created;
  }

  async update(
    id: string,
    data: Partial<Omit<Veterinario, 'id' | 'criadoEm'>>,
    userId?: string,
  ): Promise<Veterinario | null> {
    if (db.isAvailable()) {
      const current = await this.findById(id, userId);
      if (!current) return null;

      let sql = `UPDATE veterinario
         SET nome = COALESCE($2, nome),
             crmv = COALESCE($3, crmv),
             especialidade = CASE WHEN $4::boolean THEN $5 ELSE especialidade END,
             telefone = COALESCE($6, telefone),
             email = COALESCE($7, email)
         WHERE id = $1`;
      const hasEspecialidade = Object.prototype.hasOwnProperty.call(data, 'especialidade');
      const params: unknown[] = [
        id,
        data.nome ? data.nome.trim() : null,
        data.crmv ? data.crmv.trim().toUpperCase() : null,
        hasEspecialidade,
        hasEspecialidade ? data.especialidade?.trim() || null : null,
        data.telefone ?? null,
        data.email ? data.email.trim().toLowerCase() : null,
      ];
      if (userId) {
        params.push(userId);
        sql += ` AND user_id = $${params.length}`;
      } else {
        return null;
      }
      sql += ' RETURNING id, user_id AS "userId", nome, crmv, especialidade, telefone, email, criado_em AS "criadoEm"';

      const res = await db.query<any>(sql, params);
      return res.rows[0] || null;
    }

    const index = this.store.veterinarios.findIndex(
      (v) => v.id === id && (!userId || v.userId === userId),
    );
    if (index === -1) return null;

    const current = this.store.veterinarios[index];
    const updated: Veterinario = {
      ...current,
      nome: data.nome ? data.nome.trim() : current.nome,
      crmv: data.crmv ? data.crmv.trim().toUpperCase() : current.crmv,
      especialidade:
        data.especialidade !== undefined
          ? data.especialidade?.trim() || undefined
          : current.especialidade,
      telefone: data.telefone !== undefined ? data.telefone : current.telefone,
      email: data.email ? data.email.trim().toLowerCase() : current.email,
    };
    this.store.veterinarios[index] = updated;
    return updated;
  }

  async delete(id: string, userId?: string): Promise<boolean> {
    if (db.isAvailable()) {
      let sql = 'DELETE FROM veterinario WHERE id = $1';
      const params: unknown[] = [id];
      if (userId) {
        params.push(userId);
        sql += ' AND user_id = $2';
      } else {
        return false;
      }
      sql += ' RETURNING id';
      const res = await db.query(sql, params);
      return (res.rowCount ?? 0) > 0;
    }

    const idx = this.store.veterinarios.findIndex(
      (v) => v.id === id && (!userId || v.userId === userId),
    );
    if (idx === -1) return false;
    this.store.veterinarios.splice(idx, 1);
    return true;
  }
}
