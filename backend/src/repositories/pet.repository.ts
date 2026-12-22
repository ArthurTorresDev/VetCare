import crypto from 'node:crypto';
import { Pet } from '@vetcare/shared';
import { InMemoryStore } from '../models/in-memory.store.js';
import { db } from '../database/db.js';

function mapDbRowToPet(row: any): Pet {
  return {
    id: String(row.id),
    userId: row.user_id ? String(row.user_id) : (row.userId ? String(row.userId) : undefined),
    clientId: String(row.cliente_id || row.clientId),
    name: row.nome || row.name || '',
    species: row.especie || row.species || 'Outro',
    breed: row.raca || row.breed || 'SRD (Sem Raça Definida)',
    sex: row.sexo || row.sex || undefined,
    birthDate: row.data_nascimento
      ? (typeof row.data_nascimento === 'string' ? row.data_nascimento.split('T')[0] : new Date(row.data_nascimento).toISOString().split('T')[0])
      : (row.birthDate || undefined),
    weightKg: row.peso !== undefined && row.peso !== null ? Number(row.peso) : (row.weightKg ? Number(row.weightKg) : undefined),
    fotoUrl: row.foto_url || row.fotoUrl || undefined,
    alergiasMedicamentos: row.alergias_medicamentos || row.alergiasMedicamentos || undefined,
    notes: row.observacoes || row.notes || undefined,
  };
}

export class PetRepository {
  private store: InMemoryStore;

  constructor(store: InMemoryStore = InMemoryStore.getInstance()) {
    this.store = store;
  }

  async findAll(userId?: string): Promise<Pet[]> {
    if (db.isAvailable()) {
      let query = `
        SELECT id, user_id, cliente_id, nome, especie, raca, sexo,
               data_nascimento, peso, foto_url, alergias_medicamentos, observacoes
        FROM pet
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
      const pets = res.rows.map(mapDbRowToPet);

      // Sincroniza store em memória
      for (const p of pets) {
        const idx = this.store.pets.findIndex((sp) => sp.id === p.id);
        if (idx !== -1) {
          this.store.pets[idx] = p;
        } else {
          this.store.pets.push(p);
        }
      }
      return pets;
    }

    if (userId) {
      return this.store.pets.filter((p) => p.userId === userId);
    }
    return this.store.pets;
  }

  async findById(id: string, userId?: string): Promise<Pet | undefined> {
    if (db.isAvailable()) {
      let query = `
        SELECT id, user_id, cliente_id, nome, especie, raca, sexo,
               data_nascimento, peso, foto_url, alergias_medicamentos, observacoes
        FROM pet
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
        const pet = mapDbRowToPet(res.rows[0]);
        const idx = this.store.pets.findIndex((sp) => sp.id === pet.id);
        if (idx !== -1) {
          this.store.pets[idx] = pet;
        } else {
          this.store.pets.push(pet);
        }
        return pet;
      }
      return undefined;
    }

    return this.store.pets.find(
      (p) => p.id === id && (!userId || p.userId === userId),
    );
  }

  async findByClientId(clientId: string, userId?: string): Promise<Pet[]> {
    if (db.isAvailable()) {
      let query = `
        SELECT id, user_id, cliente_id, nome, especie, raca, sexo,
               data_nascimento, peso, foto_url, alergias_medicamentos, observacoes
        FROM pet
        WHERE cliente_id = $1
      `;
      const params: any[] = [clientId];
      if (userId) {
        query += ` AND user_id = $2`;
        params.push(userId);
      } else {
        return [];
      }
      query += ` ORDER BY criado_em ASC;`;
      const res = await db.query<any>(query, params);
      return res.rows.map(mapDbRowToPet);
    }

    return (await this.findAll(userId)).filter((p) => p.clientId === clientId);
  }

  async create(petData: Omit<Pet, 'id'>, userId?: string): Promise<Pet> {
    const id = crypto.randomUUID();

    const newPet: Pet = {
      id,
      userId,
      clientId: petData.clientId,
      name: petData.name.trim(),
      species: petData.species,
      breed: petData.breed?.trim() || 'SRD (Sem Raça Definida)',
      sex: petData.sex,
      birthDate: petData.birthDate,
      weightKg: petData.weightKg ? Number(petData.weightKg) : undefined,
      fotoUrl: petData.fotoUrl,
      alergiasMedicamentos: petData.alergiasMedicamentos,
      notes: petData.notes?.trim(),
    };

    if (db.isAvailable()) {
      const res = await db.query<any>(
        `INSERT INTO pet (id, user_id, cliente_id, nome, especie, raca, sexo, data_nascimento, peso, foto_url, alergias_medicamentos, observacoes, criado_em)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())
         RETURNING id, user_id, cliente_id, nome, especie, raca, sexo, data_nascimento, peso, foto_url, alergias_medicamentos, observacoes;`,
        [
          id,
          userId || null,
          newPet.clientId,
          newPet.name,
          newPet.species,
          newPet.breed,
          newPet.sex || null,
          newPet.birthDate || null,
          newPet.weightKg || null,
          newPet.fotoUrl || null,
          newPet.alergiasMedicamentos || null,
          newPet.notes || null,
        ],
      );
      const created = mapDbRowToPet(res.rows[0]);
      this.store.pets.unshift(created);
      return created;
    }

    this.store.pets.push(newPet);
    return newPet;
  }

  async update(
    id: string,
    updates: Partial<Omit<Pet, 'id' | 'clientId'>>,
    userId?: string,
  ): Promise<Pet | undefined> {
    if (db.isAvailable()) {
      const setClauses: string[] = [];
      const params: any[] = [id];
      let pIdx = 2;

      if (updates.name !== undefined) {
        setClauses.push(`nome = $${pIdx++}`);
        params.push(updates.name.trim());
      }
      if (updates.species !== undefined) {
        setClauses.push(`especie = $${pIdx++}`);
        params.push(updates.species);
      }
      if (updates.breed !== undefined) {
        setClauses.push(`raca = $${pIdx++}`);
        params.push(updates.breed.trim());
      }
      if (updates.sex !== undefined) {
        setClauses.push(`sexo = $${pIdx++}`);
        params.push(updates.sex);
      }
      if (updates.birthDate !== undefined) {
        setClauses.push(`data_nascimento = $${pIdx++}`);
        params.push(updates.birthDate || null);
      }
      if (updates.weightKg !== undefined) {
        setClauses.push(`peso = $${pIdx++}`);
        params.push(updates.weightKg ? Number(updates.weightKg) : null);
      }
      if (updates.fotoUrl !== undefined) {
        setClauses.push(`foto_url = $${pIdx++}`);
        params.push(updates.fotoUrl);
      }
      if (updates.alergiasMedicamentos !== undefined) {
        setClauses.push(`alergias_medicamentos = $${pIdx++}`);
        params.push(updates.alergiasMedicamentos);
      }
      if (updates.notes !== undefined) {
        setClauses.push(`observacoes = $${pIdx++}`);
        params.push(updates.notes?.trim() || null);
      }

      if (setClauses.length > 0) {
        let sql = `UPDATE pet SET ${setClauses.join(', ')} WHERE id = $1`;
        if (userId) {
          sql += ` AND user_id = $${pIdx}`;
          params.push(userId);
        } else {
          return undefined;
        }
        sql += ` RETURNING id, user_id, cliente_id, nome, especie, raca, sexo, data_nascimento, peso, foto_url, alergias_medicamentos, observacoes;`;
        const res = await db.query<any>(sql, params);
        if (res.rows[0]) {
          const updated = mapDbRowToPet(res.rows[0]);
          const idx = this.store.pets.findIndex((p) => p.id === id);
          if (idx !== -1) this.store.pets[idx] = updated;
          return updated;
        }
      }
    }

    const index = this.store.pets.findIndex(
      (p) => p.id === id && (!userId || p.userId === userId),
    );
    if (index === -1) return undefined;

    this.store.pets[index] = {
      ...this.store.pets[index],
      ...updates,
      name: updates.name ? updates.name.trim() : this.store.pets[index].name,
      breed: updates.breed ? updates.breed.trim() : this.store.pets[index].breed,
      fotoUrl: updates.fotoUrl !== undefined ? updates.fotoUrl : this.store.pets[index].fotoUrl,
      alergiasMedicamentos:
        updates.alergiasMedicamentos !== undefined
          ? updates.alergiasMedicamentos
          : this.store.pets[index].alergiasMedicamentos,
      notes: updates.notes !== undefined ? updates.notes?.trim() : this.store.pets[index].notes,
    };
    return this.store.pets[index];
  }

  async delete(id: string, userId?: string): Promise<boolean> {
    if (db.isAvailable()) {
      const deleted = await db.transaction(async (tx) => {
        await tx.query('DELETE FROM atendimento WHERE pet_id::text = $1', [id]);
        await tx.query('DELETE FROM appointments WHERE pet_id::text = $1', [id]);
        let sql = `DELETE FROM pet WHERE id::text = $1`;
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
        this.store.pets = this.store.pets.filter((p) => p.id !== id);
      }
      return deleted;
    }

    const initialLen = this.store.pets.length;
    this.store.pets = this.store.pets.filter(
      (p) => !(p.id === id && (!userId || p.userId === userId)),
    );
    return this.store.pets.length < initialLen;
  }
}
