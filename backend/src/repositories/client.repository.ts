import crypto from 'node:crypto';
import { Client } from '@vetcare/shared';
import { InMemoryStore } from '../models/in-memory.store.js';
import { db } from '../database/db.js';

function mapDbRowToClient(row: any): Client {
  return {
    id: String(row.id),
    userId: row.user_id ? String(row.user_id) : (row.userId ? String(row.userId) : undefined),
    name: row.nome || row.name || '',
    phone: row.telefone || row.phone || '',
    email: row.email || '',
    cpf: row.cpf || undefined,
    whatsapp: row.whatsapp || undefined,
    endereco: row.endereco || undefined,
    createdAt: row.criado_em
      ? new Date(row.criado_em).toISOString()
      : (row.createdAt || new Date().toISOString()),
  };
}

export class ClientRepository {
  private store: InMemoryStore;

  constructor(store: InMemoryStore = InMemoryStore.getInstance()) {
    this.store = store;
  }

  async findAll(userId?: string): Promise<Client[]> {
    if (db.isAvailable()) {
      let query = `
        SELECT id, user_id, nome, cpf, telefone, whatsapp, email, endereco, criado_em
        FROM cliente
      `;
      const params: any[] = [];
      if (userId) {
        query += ` WHERE user_id = $1`;
        params.push(userId);
      } else {
        return [];
      }
      query += ` ORDER BY criado_em DESC;`;
      const res = await db.query<any>(query, params);
      return res.rows.map(mapDbRowToClient);
    }

    if (userId) {
      return this.store.clientes.filter((c) => c.userId === userId);
    }
    return this.store.clientes;
  }

  async findById(id: string, userId?: string): Promise<Client | undefined> {
    if (db.isAvailable()) {
      let query = `
        SELECT id, user_id, nome, cpf, telefone, whatsapp, email, endereco, criado_em
        FROM cliente
        WHERE id = $1
      `;
      const params: any[] = [id];
      if (userId) {
        query += ` AND user_id = $2`;
        params.push(userId);
      } else {
        return undefined;
      }
      query += ` LIMIT 1;`;
      const res = await db.query<any>(query, params);
      if (res.rows[0]) {
        const client = mapDbRowToClient(res.rows[0]);
        const idx = this.store.clientes.findIndex((sc) => sc.id === client.id);
        if (idx !== -1) {
          this.store.clientes[idx] = client;
        } else {
          this.store.clientes.push(client);
        }
        return client;
      }
      return undefined;
    }

    return this.store.clientes.find(
      (c) => c.id === id && (!userId || c.userId === userId),
    );
  }

  async search(query: string, userId?: string): Promise<Client[]> {
    const trimmed = query.trim().toLowerCase();
    if (trimmed.length < 2) return [];

    if (db.isAvailable()) {
      let sql = `
        SELECT id, user_id, nome, cpf, telefone, whatsapp, email, endereco, criado_em
        FROM cliente
        WHERE (
          LOWER(nome) LIKE $1
          OR telefone LIKE $1
          OR (email IS NOT NULL AND LOWER(email) LIKE $1)
          OR (cpf IS NOT NULL AND cpf LIKE $1)
        )
      `;
      const params: any[] = [`%${trimmed}%`];
      if (userId) {
        sql += ` AND user_id = $2`;
        params.push(userId);
      } else {
        return [];
      }
      sql += ` ORDER BY criado_em DESC;`;
      const res = await db.query<any>(sql, params);
      return res.rows.map(mapDbRowToClient);
    }

    return (await this.findAll(userId)).filter(
      (c) =>
        c.name.toLowerCase().includes(trimmed) ||
        c.phone.includes(trimmed) ||
        c.email.toLowerCase().includes(trimmed) ||
        (c.cpf && c.cpf.includes(trimmed)),
    );
  }

  async create(clientData: Omit<Client, 'id' | 'createdAt'>, userId?: string): Promise<Client> {
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    const newClient: Client = {
      id,
      userId,
      name: clientData.name.trim(),
      phone: clientData.phone.trim(),
      email: clientData.email ? clientData.email.trim() : '',
      cpf: clientData.cpf?.trim(),
      whatsapp: clientData.whatsapp?.trim(),
      endereco: clientData.endereco?.trim(),
      createdAt,
    };

    if (db.isAvailable()) {
      const res = await db.query<any>(
        `INSERT INTO cliente (id, user_id, nome, cpf, telefone, whatsapp, email, endereco, criado_em)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
         RETURNING id, user_id, nome, cpf, telefone, whatsapp, email, endereco, criado_em;`,
        [
          id,
          userId || null,
          newClient.name,
          newClient.cpf || null,
          newClient.phone,
          newClient.whatsapp || null,
          newClient.email || null,
          newClient.endereco || null,
        ],
      );
      const created = mapDbRowToClient(res.rows[0]);
      this.store.clientes.unshift(created);
      return created;
    }

    this.store.clientes.push(newClient);
    return newClient;
  }

  async update(
    id: string,
    updates: Partial<Omit<Client, 'id' | 'createdAt'>>,
    userId?: string,
  ): Promise<Client | undefined> {
    if (db.isAvailable()) {
      const setClauses: string[] = [];
      const params: any[] = [id];
      let pIdx = 2;

      if (updates.name !== undefined) {
        setClauses.push(`nome = $${pIdx++}`);
        params.push(updates.name.trim());
      }
      if (updates.phone !== undefined) {
        setClauses.push(`telefone = $${pIdx++}`);
        params.push(updates.phone.trim());
      }
      if (updates.email !== undefined) {
        setClauses.push(`email = $${pIdx++}`);
        params.push(updates.email.trim());
      }
      if (updates.cpf !== undefined) {
        setClauses.push(`cpf = $${pIdx++}`);
        params.push(updates.cpf?.trim() || null);
      }
      if (updates.whatsapp !== undefined) {
        setClauses.push(`whatsapp = $${pIdx++}`);
        params.push(updates.whatsapp?.trim() || null);
      }
      if (updates.endereco !== undefined) {
        setClauses.push(`endereco = $${pIdx++}`);
        params.push(updates.endereco?.trim() || null);
      }

      if (setClauses.length > 0) {
        let sql = `UPDATE cliente SET ${setClauses.join(', ')} WHERE id = $1`;
        if (userId) {
          sql += ` AND user_id = $${pIdx}`;
          params.push(userId);
        } else {
          return undefined;
        }
        sql += ` RETURNING id, user_id, nome, cpf, telefone, whatsapp, email, endereco, criado_em;`;
        const res = await db.query<any>(sql, params);
        if (res.rows[0]) {
          const updated = mapDbRowToClient(res.rows[0]);
          const idx = this.store.clientes.findIndex((c) => c.id === id);
          if (idx !== -1) this.store.clientes[idx] = updated;
          return updated;
        }
      }
    }

    const index = this.store.clientes.findIndex(
      (c) => c.id === id && (!userId || c.userId === userId),
    );
    if (index === -1) return undefined;

    this.store.clientes[index] = {
      ...this.store.clientes[index],
      ...updates,
      name: updates.name ? updates.name.trim() : this.store.clientes[index].name,
      phone: updates.phone ? updates.phone.trim() : this.store.clientes[index].phone,
      email: updates.email ? updates.email.trim() : this.store.clientes[index].email,
      cpf: updates.cpf !== undefined ? updates.cpf?.trim() : this.store.clientes[index].cpf,
      whatsapp: updates.whatsapp !== undefined ? updates.whatsapp?.trim() : this.store.clientes[index].whatsapp,
      endereco: updates.endereco !== undefined ? updates.endereco?.trim() : this.store.clientes[index].endereco,
    };
    return this.store.clientes[index];
  }

  async delete(id: string, userId?: string): Promise<boolean> {
    if (db.isAvailable()) {
      const deleted = await db.transaction(async (tx) => {
        await tx.query(
          'DELETE FROM atendimento WHERE pet_id::text IN (SELECT id::text FROM pet WHERE cliente_id::text = $1)',
          [id],
        );
        await tx.query(
          'DELETE FROM appointments WHERE client_id::text = $1 OR pet_id::text IN (SELECT id::text FROM pet WHERE cliente_id::text = $1)',
          [id],
        );
        await tx.query('DELETE FROM pet WHERE cliente_id::text = $1', [id]);
        let sql = `DELETE FROM cliente WHERE id::text = $1`;
        const params: any[] = [id];
        if (userId) {
          sql += ` AND user_id = $2`;
          params.push(userId);
        } else {
          return false;
        }
        sql += ` RETURNING id;`;
        const res = await tx.query<any>(sql, params);
        return (res.rowCount || 0) > 0;
      });
      if (deleted) {
        this.store.clientes = this.store.clientes.filter((c) => c.id !== id);
      }
      return deleted;
    }

    const initialLen = this.store.clientes.length;
    this.store.clientes = this.store.clientes.filter(
      (c) => !(c.id === id && (!userId || c.userId === userId)),
    );
    return this.store.clientes.length < initialLen;
  }
}
