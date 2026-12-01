import crypto from 'node:crypto';
import {
  Appointment,
  AppointmentDetailedView,
  AppointmentStatus,
} from '@vetcare/shared';
import { InMemoryStore } from '../models/in-memory.store.js';
import { db } from '../database/db.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value?: string | null): value is string {
  return Boolean(value && UUID_REGEX.test(value));
}

function mapStatusToAtendimentoPt(status: AppointmentStatus): string {
  switch (status) {
    case 'AGENDADO':
      return 'Agendado';
    case 'CONFIRMADO':
      return 'Confirmado';
    case 'EM_ATENDIMENTO':
      return 'Em Atendimento';
    case 'CONCLUIDO':
      return 'Concluído';
    case 'CANCELADO':
      return 'Cancelado';
    case 'NAO_COMPARECEU':
      return 'Não Compareceu';
    default:
      return status;
  }
}

function mapDbRowToAppointment(row: any): Appointment {
  return {
    id: String(row.id),
    userId: row.user_id ? String(row.user_id) : undefined,
    clientId: String(row.client_id),
    petId: String(row.pet_id),
    serviceId: String(row.service_id),
    veterinarianName: row.veterinarian_name || 'Veterinário(a) Clínico',
    startTime: new Date(row.start_time).toISOString(),
    endTime: new Date(row.end_time).toISOString(),
    status: (row.status || 'AGENDADO') as AppointmentStatus,
    notes: row.notes || undefined,
    googleSyncStatus: (row.google_sync_status || 'SYNCED') as Appointment['googleSyncStatus'],
    createdByUser: row.created_by_user || undefined,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

export class AppointmentRepository {
  private store: InMemoryStore;

  constructor(store: InMemoryStore = InMemoryStore.getInstance()) {
    this.store = store;
  }

  getClients(userId?: string) {
    if (userId) return this.store.clientes.filter((c) => !c.userId || c.userId === userId);
    return this.store.clientes;
  }

  getPets(userId?: string) {
    if (userId) return this.store.pets.filter((p) => !p.userId || p.userId === userId);
    return this.store.pets;
  }

  getServices(userId?: string) {
    if (userId) return this.store.services.filter((s) => !s.userId || s.userId === userId);
    return this.store.services;
  }

  private mapDbRowToDetailedView(row: any, userId?: string): AppointmentDetailedView {
    const base = mapDbRowToAppointment(row);
    const fallbackClient = this.getClients(userId).find((c) => c.id === base.clientId);
    const fallbackPet = this.getPets(userId).find((p) => p.id === base.petId);
    const fallbackService = this.getServices(userId).find((s) => s.id === base.serviceId);

    return {
      ...base,
      clientName: row.client_name || fallbackClient?.name || 'Cliente Desconhecido',
      clientPhone: row.client_phone || fallbackClient?.phone || '-',
      clientEmail: row.client_email || fallbackClient?.email || '-',
      petName: row.pet_name || fallbackPet?.name || 'Pet Desconhecido',
      petSpecies: row.pet_species || fallbackPet?.species || '-',
      petBreed: row.pet_breed || fallbackPet?.breed || '-',
      serviceName: row.service_name || fallbackService?.name || 'Serviço Personalizado',
      serviceCategory: row.service_category || fallbackService?.category || 'CONSULTA',
      servicePrice:
        row.service_price !== undefined && row.service_price !== null
          ? Number(row.service_price)
          : fallbackService?.price || 0,
      serviceColor: row.service_color || fallbackService?.colorHex || '#0284c7',
    };
  }

  private async resolveDefaultVeterinarioId(
    vetName: string,
    userId?: string,
  ): Promise<string> {
    const byName = await db.query<{ id: string }>(
      `SELECT id FROM veterinario WHERE LOWER(nome) = LOWER($1) LIMIT 1`,
      [vetName],
    );
    if (byName.rows[0]?.id) return byName.rows[0].id;

    const anyVet = await db.query<{ id: string }>(
      `SELECT id FROM veterinario ORDER BY criado_em ASC LIMIT 1`,
    );
    if (anyVet.rows[0]?.id) return anyVet.rows[0].id;

    const newId = crypto.randomUUID();
    const crmv = `CRMV-${newId.slice(0, 8).toUpperCase()}`;
    const email = `vet.${newId.slice(0, 8)}@vetcare.local`;
    await db.query(
      `INSERT INTO veterinario (id, user_id, nome, crmv, email)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT DO NOTHING`,
      [newId, isUuid(userId) ? userId : null, vetName || 'Veterinário(a) Clínico', crmv, email],
    );

    const check = await db.query<{ id: string }>(
      `SELECT id FROM veterinario WHERE id = $1 OR email = $2 LIMIT 1`,
      [newId, email],
    );
    return check.rows[0]?.id || newId;
  }

  private async resolveDefaultAtendenteId(
    createdByUser?: string,
    userId?: string,
  ): Promise<string> {
    if (isUuid(userId)) {
      const byUser = await db.query<{ id: string }>(
        `SELECT id FROM atendente WHERE user_id = $1 LIMIT 1`,
        [userId],
      );
      if (byUser.rows[0]?.id) return byUser.rows[0].id;
    }

    const anyAtendente = await db.query<{ id: string }>(
      `SELECT id FROM atendente ORDER BY criado_em ASC LIMIT 1`,
    );
    if (anyAtendente.rows[0]?.id) return anyAtendente.rows[0].id;

    const newId = crypto.randomUUID();
    const email = `recepcao.${newId.slice(0, 8)}@vetcare.local`;
    await db.query(
      `INSERT INTO atendente (id, user_id, nome, email)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT DO NOTHING`,
      [newId, isUuid(userId) ? userId : null, createdByUser || 'Recepção (VetCare)', email],
    );

    const check = await db.query<{ id: string }>(
      `SELECT id FROM atendente WHERE id = $1 OR email = $2 LIMIT 1`,
      [newId, email],
    );
    return check.rows[0]?.id || newId;
  }

  private async syncAtendimentoOnCreate(
    appointment: Appointment,
    serviceName: string,
    userId?: string,
  ): Promise<void> {
    if (!db.isAvailable() || !isUuid(appointment.petId)) {
      return;
    }

    try {
      const petExists = await db.query<{ id: string }>(
        `SELECT id FROM pet WHERE id = $1 LIMIT 1`,
        [appointment.petId],
      );
      if (!petExists.rows[0]) {
        return;
      }

      const [vetId, atendenteId] = await Promise.all([
        this.resolveDefaultVeterinarioId(appointment.veterinarianName, userId),
        this.resolveDefaultAtendenteId(appointment.createdByUser, userId),
      ]);

      const atendimentoId = isUuid(appointment.id) ? appointment.id : crypto.randomUUID();

      await db.query(
        `INSERT INTO atendimento (
           id, user_id, appointment_id, pet_id, veterinario_id, atendente_id,
           tipo_servico, data_hora, status, observacoes, criado_em
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
         ON CONFLICT (id) DO UPDATE SET
           data_hora = EXCLUDED.data_hora,
           status = EXCLUDED.status,
           observacoes = EXCLUDED.observacoes`,
        [
          atendimentoId,
          isUuid(userId) ? userId : null,
          appointment.id,
          appointment.petId,
          vetId,
          atendenteId,
          serviceName.slice(0, 80),
          appointment.startTime,
          mapStatusToAtendimentoPt(appointment.status),
          appointment.notes || null,
        ],
      );
    } catch (err) {
      console.error('[AppointmentRepository.syncAtendimentoOnCreate Error]:', err);
    }
  }

  private async syncAtendimentoOnUpdate(
    id: string,
    updates: Partial<Appointment>,
    serviceNameHint?: string,
  ): Promise<void> {
    if (!db.isAvailable()) return;
    try {
      await db.query(
        `UPDATE atendimento
         SET pet_id = COALESCE($2, pet_id),
             tipo_servico = COALESCE($3, tipo_servico),
             data_hora = COALESCE($4, data_hora),
             status = COALESCE($5, status),
             observacoes = COALESCE($6, observacoes)
         WHERE id::text = $1 OR appointment_id = $1`,
        [
          id,
          isUuid(updates.petId) ? updates.petId : null,
          serviceNameHint ? serviceNameHint.slice(0, 80) : null,
          updates.startTime || null,
          updates.status ? mapStatusToAtendimentoPt(updates.status) : null,
          updates.notes !== undefined ? updates.notes : null,
        ],
      );
    } catch (err) {
      console.error('[AppointmentRepository.syncAtendimentoOnUpdate Error]:', err);
    }
  }

  async findAll(userId?: string): Promise<Appointment[]> {
    if (db.isAvailable()) {
      let sql = `
        SELECT id, user_id, client_id, pet_id, service_id, veterinarian_name,
               start_time, end_time, status, notes, google_sync_status,
               created_by_user, created_at, updated_at
        FROM appointments
      `;
      const params: any[] = [];
      if (isUuid(userId)) {
        params.push(userId);
        sql += ` WHERE user_id = $1 OR user_id IS NULL`;
      }
      sql += ` ORDER BY start_time ASC`;
      const res = await db.query<any>(sql, params);
      const list = res.rows.map(mapDbRowToAppointment);

      for (const appt of list) {
        const idx = this.store.appointments.findIndex((a) => a.id === appt.id);
        if (idx !== -1) this.store.appointments[idx] = appt;
        else this.store.appointments.push(appt);
      }
      return list;
    }

    if (userId) {
      return this.store.appointments.filter(
        (a) => !a.userId || a.userId === userId || a.createdByUser === userId,
      );
    }
    return this.store.appointments;
  }

  async findById(id: string, userId?: string): Promise<Appointment | undefined> {
    if (db.isAvailable()) {
      let sql = `
        SELECT id, user_id, client_id, pet_id, service_id, veterinarian_name,
               start_time, end_time, status, notes, google_sync_status,
               created_by_user, created_at, updated_at
        FROM appointments
        WHERE id = $1
      `;
      const params: any[] = [id];
      if (isUuid(userId)) {
        params.push(userId);
        sql += ` AND (user_id = $2 OR user_id IS NULL)`;
      }
      sql += ` LIMIT 1`;
      const res = await db.query<any>(sql, params);
      return res.rows[0] ? mapDbRowToAppointment(res.rows[0]) : undefined;
    }

    return this.store.appointments.find(
      (a) => a.id === id && (!userId || !a.userId || a.userId === userId || a.createdByUser === userId),
    );
  }

  async findDetailedById(id: string, userId?: string): Promise<AppointmentDetailedView | undefined> {
    if (db.isAvailable()) {
      let sql = `
        SELECT a.id, a.user_id, a.client_id, a.pet_id, a.service_id, a.veterinarian_name,
               a.start_time, a.end_time, a.status, a.notes, a.google_sync_status,
               a.created_by_user, a.created_at, a.updated_at,
               c.nome AS client_name, c.telefone AS client_phone, c.email AS client_email,
               p.nome AS pet_name, p.especie AS pet_species, p.raca AS pet_breed,
               s.name AS service_name, s.category AS service_category,
               s.price AS service_price, s.color_hex AS service_color
        FROM appointments a
        LEFT JOIN cliente c ON c.id::text = a.client_id
        LEFT JOIN pet p ON p.id::text = a.pet_id
        LEFT JOIN clinic_services s ON s.id = a.service_id
        WHERE a.id = $1
      `;
      const params: any[] = [id];
      if (isUuid(userId)) {
        params.push(userId);
        sql += ` AND (a.user_id = $2 OR a.user_id IS NULL)`;
      }
      sql += ` LIMIT 1`;
      const res = await db.query<any>(sql, params);
      return res.rows[0] ? this.mapDbRowToDetailedView(res.rows[0], userId) : undefined;
    }

    const appt = await this.findById(id, userId);
    return appt ? this.toDetailedView(appt, userId) : undefined;
  }

  async findAllDetailed(userId?: string): Promise<AppointmentDetailedView[]> {
    if (db.isAvailable()) {
      let sql = `
        SELECT a.id, a.user_id, a.client_id, a.pet_id, a.service_id, a.veterinarian_name,
               a.start_time, a.end_time, a.status, a.notes, a.google_sync_status,
               a.created_by_user, a.created_at, a.updated_at,
               c.nome AS client_name, c.telefone AS client_phone, c.email AS client_email,
               p.nome AS pet_name, p.especie AS pet_species, p.raca AS pet_breed,
               s.name AS service_name, s.category AS service_category,
               s.price AS service_price, s.color_hex AS service_color
        FROM appointments a
        LEFT JOIN cliente c ON c.id::text = a.client_id
        LEFT JOIN pet p ON p.id::text = a.pet_id
        LEFT JOIN clinic_services s ON s.id = a.service_id
      `;
      const params: any[] = [];
      if (isUuid(userId)) {
        params.push(userId);
        sql += ` WHERE a.user_id = $1 OR a.user_id IS NULL`;
      }
      sql += ` ORDER BY a.start_time ASC`;
      const res = await db.query<any>(sql, params);
      return res.rows.map((row) => this.mapDbRowToDetailedView(row, userId));
    }

    const all = await this.findAll(userId);
    return all.map((a) => this.toDetailedView(a, userId));
  }

  async create(
    appointment: Appointment,
    userId?: string,
    serviceNameHint?: string,
  ): Promise<AppointmentDetailedView> {
    const validUserId = isUuid(userId) ? userId : isUuid(appointment.userId) ? appointment.userId : undefined;
    const enriched: Appointment = {
      ...appointment,
      userId: validUserId,
      createdByUser: appointment.createdByUser || 'Recepção (VetCare)',
    };

    if (db.isAvailable()) {
      await db.query(
        `INSERT INTO appointments (
           id, user_id, client_id, pet_id, service_id, veterinarian_name,
           start_time, end_time, status, notes, google_sync_status,
           created_by_user, created_at, updated_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [
          enriched.id,
          validUserId || null,
          enriched.clientId,
          enriched.petId,
          enriched.serviceId,
          enriched.veterinarianName,
          enriched.startTime,
          enriched.endTime,
          enriched.status,
          enriched.notes || null,
          enriched.googleSyncStatus || 'SYNCED',
          enriched.createdByUser || null,
          enriched.createdAt,
          enriched.updatedAt,
        ],
      );

      this.store.appointments.push(enriched);

      const detailed = await this.findDetailedById(enriched.id, validUserId);
      const resolvedServiceName =
        serviceNameHint || detailed?.serviceName || 'Consulta Veterinária';

      await this.syncAtendimentoOnCreate(enriched, resolvedServiceName, validUserId);

      return detailed || this.toDetailedView(enriched, validUserId);
    }

    const memEnriched: Appointment = {
      ...appointment,
      userId: userId || appointment.userId,
      createdByUser: userId || appointment.createdByUser,
    };
    this.store.appointments.push(memEnriched);
    return this.toDetailedView(memEnriched, userId);
  }

  async update(
    id: string,
    updates: Partial<Appointment>,
    userId?: string,
  ): Promise<AppointmentDetailedView | undefined> {
    if (db.isAvailable()) {
      let sql = `
        UPDATE appointments
        SET client_id = COALESCE($2, client_id),
            pet_id = COALESCE($3, pet_id),
            service_id = COALESCE($4, service_id),
            veterinarian_name = COALESCE($5, veterinarian_name),
            start_time = COALESCE($6, start_time),
            end_time = COALESCE($7, end_time),
            status = COALESCE($8, status),
            notes = COALESCE($9, notes),
            updated_at = NOW()
        WHERE id = $1
      `;
      const params: any[] = [
        id,
        updates.clientId ?? null,
        updates.petId ?? null,
        updates.serviceId ?? null,
        updates.veterinarianName ?? null,
        updates.startTime ?? null,
        updates.endTime ?? null,
        updates.status ?? null,
        updates.notes !== undefined ? updates.notes : null,
      ];
      if (isUuid(userId)) {
        params.push(userId);
        sql += ` AND (user_id = $${params.length} OR user_id IS NULL)`;
      }
      sql += ` RETURNING id`;

      const res = await db.query<{ id: string }>(sql, params);
      if (!res.rows[0]) return undefined;

      const detailed = await this.findDetailedById(id, userId);
      await this.syncAtendimentoOnUpdate(
        id,
        updates,
        updates.serviceId ? detailed?.serviceName : undefined,
      );

      const idx = this.store.appointments.findIndex((a) => a.id === id);
      if (idx !== -1) {
        this.store.appointments[idx] = {
          ...this.store.appointments[idx],
          ...updates,
          updatedAt: new Date().toISOString(),
        };
      }

      return detailed;
    }

    const index = this.store.appointments.findIndex(
      (a) => a.id === id && (!userId || !a.userId || a.userId === userId || a.createdByUser === userId),
    );
    if (index === -1) return undefined;

    this.store.appointments[index] = {
      ...this.store.appointments[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    return this.toDetailedView(this.store.appointments[index], userId);
  }

  async updateStatus(
    id: string,
    status: AppointmentStatus,
    userId?: string,
  ): Promise<AppointmentDetailedView | undefined> {
    return this.update(id, { status }, userId);
  }

  async delete(id: string, userId?: string): Promise<boolean> {
    if (db.isAvailable()) {
      let sql = `DELETE FROM appointments WHERE id = $1`;
      const params: any[] = [id];
      if (isUuid(userId)) {
        params.push(userId);
        sql += ` AND (user_id = $2 OR user_id IS NULL)`;
      }
      const res = await db.query(sql, params);
      if ((res.rowCount ?? 0) > 0) {
        await db.query(
          `DELETE FROM atendimento WHERE id::text = $1 OR appointment_id = $1`,
          [id],
        );
        this.store.appointments = this.store.appointments.filter((a) => a.id !== id);
        return true;
      }
      return false;
    }

    const index = this.store.appointments.findIndex(
      (a) => a.id === id && (!userId || !a.userId || a.userId === userId || a.createdByUser === userId),
    );
    if (index === -1) return false;
    this.store.appointments.splice(index, 1);
    return true;
  }

  toDetailedView(appt: Appointment, userId?: string): AppointmentDetailedView {
    const client = this.getClients(userId).find((c) => c.id === appt.clientId);
    const pet = this.getPets(userId).find((p) => p.id === appt.petId);
    const service = this.getServices(userId).find((s) => s.id === appt.serviceId);

    return {
      ...appt,
      clientName: client?.name || 'Cliente Desconhecido',
      clientPhone: client?.phone || '-',
      clientEmail: client?.email || '-',
      petName: pet?.name || 'Pet Desconhecido',
      petSpecies: pet?.species || '-',
      petBreed: pet?.breed || '-',
      serviceName: service?.name || 'Serviço Personalizado',
      serviceCategory: service?.category || 'CONSULTA',
      servicePrice: service?.price || 0,
      serviceColor: service?.colorHex || '#0284c7',
    };
  }
}
