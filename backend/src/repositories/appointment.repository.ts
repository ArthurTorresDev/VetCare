import crypto from 'node:crypto';
import {
  Appointment,
  AppointmentDetailedView,
  AppointmentStatus,
} from '@vetcare/shared';
import { InMemoryStore } from '../models/in-memory.store.js';
import { db } from '../database/db.js';
import { createIdempotencyKey, enqueueOutboxEvent } from '../services/outbox.service.js';

export interface AppointmentNotificationInput {
  type: 'CONFIRMACAO' | 'LEMBRETE' | 'ALTERACAO' | 'CANCELAMENTO';
  recipientEmail: string;
  recipientName: string;
  subject: string;
  body: string;
}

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
    resourceId: row.resource_id ? String(row.resource_id) : undefined,
    veterinarianName: row.veterinarian_name || 'Veterinário(a) Clínico',
    startTime: new Date(row.start_time).toISOString(),
    endTime: new Date(row.end_time).toISOString(),
    status: (row.status || 'AGENDADO') as AppointmentStatus,
    notes: row.notes || undefined,
    triageAnswers: row.triage_answers || undefined,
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
    if (userId) return this.store.clientes.filter((c) => c.userId === userId);
    return this.store.clientes;
  }

  getPets(userId?: string) {
    if (userId) return this.store.pets.filter((p) => p.userId === userId);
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
      resourceName: row.resource_name || undefined,
      resourceType: row.resource_type || undefined,
      resourceOfficeName: row.resource_office_name || undefined,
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
        SELECT id, user_id, client_id, pet_id, service_id, resource_id, veterinarian_name,
               start_time, end_time, status, notes, triage_answers, google_sync_status,
               created_by_user, created_at, updated_at
        FROM appointments
      `;
      const params: any[] = [];
      if (isUuid(userId)) {
        params.push(userId);
        sql += ` WHERE user_id = $1`;
      } else {
        return [];
      }
      sql += ` ORDER BY start_time ASC`;
      const res = await db.query<any>(sql, params);
      return res.rows.map(mapDbRowToAppointment);
    }

    if (userId) {
      return this.store.appointments.filter(
        (a) => a.userId === userId,
      );
    }
    return this.store.appointments;
  }

  async findById(id: string, userId?: string): Promise<Appointment | undefined> {
    if (db.isAvailable()) {
      let sql = `
        SELECT id, user_id, client_id, pet_id, service_id, resource_id, veterinarian_name,
               start_time, end_time, status, notes, triage_answers, google_sync_status,
               created_by_user, created_at, updated_at
        FROM appointments
        WHERE id = $1
      `;
      const params: any[] = [id];
      if (isUuid(userId)) {
        params.push(userId);
        sql += ` AND user_id = $2`;
      } else {
        return undefined;
      }
      sql += ` LIMIT 1`;
      const res = await db.query<any>(sql, params);
      return res.rows[0] ? mapDbRowToAppointment(res.rows[0]) : undefined;
    }

    return this.store.appointments.find(
      (a) => a.id === id && (!userId || a.userId === userId),
    );
  }

  async findDetailedById(id: string, userId?: string): Promise<AppointmentDetailedView | undefined> {
    if (db.isAvailable()) {
      let sql = `
        SELECT a.id, a.user_id, a.client_id, a.pet_id, a.service_id, a.resource_id, a.veterinarian_name,
               a.start_time, a.end_time, a.status, a.notes, a.triage_answers, a.google_sync_status,
               a.created_by_user, a.created_at, a.updated_at,
               c.nome AS client_name, c.telefone AS client_phone, c.email AS client_email,
               p.nome AS pet_name, p.especie AS pet_species, p.raca AS pet_breed,
               s.name AS service_name, s.category AS service_category,
               s.price AS service_price, s.color_hex AS service_color,
               r.name AS resource_name, r.type AS resource_type, r.office_name AS resource_office_name
        FROM appointments a
        LEFT JOIN cliente c ON c.id::text = a.client_id
        LEFT JOIN pet p ON p.id::text = a.pet_id
        LEFT JOIN clinic_services s ON s.id = a.service_id
        LEFT JOIN clinic_resources r ON r.id::text = a.resource_id
        WHERE a.id = $1
      `;
      const params: any[] = [id];
      if (isUuid(userId)) {
        params.push(userId);
        sql += ` AND a.user_id = $2`;
      } else {
        return undefined;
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
        SELECT a.id, a.user_id, a.client_id, a.pet_id, a.service_id, a.resource_id, a.veterinarian_name,
               a.start_time, a.end_time, a.status, a.notes, a.triage_answers, a.google_sync_status,
               a.created_by_user, a.created_at, a.updated_at,
               c.nome AS client_name, c.telefone AS client_phone, c.email AS client_email,
               p.nome AS pet_name, p.especie AS pet_species, p.raca AS pet_breed,
               s.name AS service_name, s.category AS service_category,
               s.price AS service_price, s.color_hex AS service_color,
               r.name AS resource_name, r.type AS resource_type, r.office_name AS resource_office_name
        FROM appointments a
        LEFT JOIN cliente c ON c.id::text = a.client_id
        LEFT JOIN pet p ON p.id::text = a.pet_id
        LEFT JOIN clinic_services s ON s.id = a.service_id
        LEFT JOIN clinic_resources r ON r.id::text = a.resource_id
      `;
      const params: any[] = [];
      if (isUuid(userId)) {
        params.push(userId);
        sql += ` WHERE a.user_id = $1`;
      } else {
        return [];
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
    const detailed = await this.findDetailedById(appointment.id, userId);
    const serviceName = serviceNameHint || detailed?.serviceName || 'Consulta Veterinária';
    const saved = await this.createBatch([{ appointment, serviceName }], userId);
    if (!saved[0]) throw new Error('Falha ao salvar o agendamento.');
    return saved[0];
  }

  async createBatch(
    items: {
      appointment: Appointment;
      serviceName: string;
      resourceName?: string;
      bufferMinutes?: number;
      notification?: AppointmentNotificationInput;
    }[],
    userId?: string,
  ): Promise<AppointmentDetailedView[]> {
    if (items.length === 0) return [];
    const prepared = items.map(({ appointment, ...meta }) => ({
      ...meta,
      appointment: {
        ...appointment,
        userId: isUuid(userId) ? userId : undefined,
        createdByUser: appointment.createdByUser || 'Recepção (VetCare)',
      },
    }));

    if (!db.isAvailable()) {
      const existing = this.store.appointments.filter(
        (appointment) =>
          appointment.status !== 'CANCELADO' &&
          (!userId || appointment.userId === userId),
      );
      for (const item of prepared) {
        const collision = existing.find((appointment) =>
          (() => {
            const overlap = new Date(item.appointment.startTime) < new Date(appointment.endTime) &&
              new Date(item.appointment.endTime) > new Date(appointment.startTime);
            const sameProfessional = appointment.veterinarianName.toLowerCase() === item.appointment.veterinarianName.toLowerCase();
            const bookedService = this.store.services.find((service) => service.id === appointment.serviceId);
            const sameResource = Boolean(item.resourceName && bookedService?.requiredResource &&
              item.resourceName.toLowerCase() === bookedService.requiredResource.toLowerCase());
            const resourceOverlap = sameResource &&
              new Date(item.appointment.startTime) < new Date(new Date(appointment.endTime).getTime() + (bookedService?.resourceBufferMinutes ?? 15) * 60_000) &&
              new Date(item.appointment.endTime).getTime() + (item.bufferMinutes ?? 15) * 60_000 > new Date(appointment.startTime).getTime();
            return overlap && sameProfessional || resourceOverlap;
          })());
        if (collision) {
          throw Object.assign(new Error('O profissional já possui um atendimento neste horário.'), {
            statusCode: 409, code: 'SCHEDULE_CONFLICT', conflict: collision,
          });
        }
        existing.push(item.appointment);
      }
      this.store.appointments.push(...prepared.map((item) => item.appointment));
      return prepared.map((item) => this.toDetailedView(item.appointment, userId));
    }

    await db.transaction(async (transaction) => {
      const lockKeys = new Set<string>();
      for (const { appointment, resourceName } of prepared) {
        lockKeys.add(`professional:${appointment.veterinarianName.toLocaleLowerCase()}`);
        if (resourceName) lockKeys.add(`resource:${resourceName.toLocaleLowerCase()}`);
      }
      for (const key of [...lockKeys].sort()) {
        await transaction.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [key]);
      }

      for (const item of prepared) {
        const appointment = item.appointment;
        const conflict = await transaction.query<{ id: string }>(
          `SELECT a.id
           FROM appointments a
           LEFT JOIN clinic_services s ON s.id = a.service_id
           WHERE UPPER(a.status) <> 'CANCELADO'
             AND ((LOWER(a.veterinarian_name) = LOWER($1)
                   AND $2::timestamptz < a.end_time AND $3::timestamptz > a.start_time)
               OR ($4::text IS NOT NULL
                   AND LOWER(s.required_resource) = LOWER($4)
                   AND $2::timestamptz < a.end_time + make_interval(mins => COALESCE(s.resource_buffer_minutes, 15))
                   AND $3::timestamptz + make_interval(mins => $5) > a.start_time))
           LIMIT 1`,
          [appointment.veterinarianName, appointment.startTime, appointment.endTime,
            item.resourceName || null, item.bufferMinutes ?? 15],
        );
        if (conflict.rows[0]) {
          throw Object.assign(new Error('O profissional ou recurso necessário já está ocupado neste horário.'), {
            statusCode: 409, code: 'SCHEDULE_CONFLICT', conflict: conflict.rows[0],
          });
        }
        await transaction.query(
          `INSERT INTO appointments (
             id, user_id, client_id, pet_id, service_id, resource_id, veterinarian_name,
             start_time, end_time, status, notes, triage_answers, google_sync_status,
             created_by_user, created_at, updated_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb, $13, $14, $15, $16)`,
          [appointment.id, appointment.userId || null, appointment.clientId, appointment.petId,
            appointment.serviceId, appointment.resourceId || null, appointment.veterinarianName, appointment.startTime, appointment.endTime,
            appointment.status, appointment.notes || null,
            appointment.triageAnswers ? JSON.stringify(appointment.triageAnswers) : null,
            appointment.googleSyncStatus, appointment.createdByUser || null,
            appointment.createdAt, appointment.updatedAt],
        );
        await enqueueOutboxEvent(transaction, {
          eventType: 'appointment.created',
          aggregateType: 'APPOINTMENT',
          aggregateId: appointment.id,
          userId: appointment.userId,
          idempotencyKey: createIdempotencyKey('appointment', appointment.id, 'created'),
          payload: {
            appointmentId: appointment.id,
            clientId: appointment.clientId,
            petId: appointment.petId,
            serviceId: appointment.serviceId,
            veterinarianName: appointment.veterinarianName,
            startTime: appointment.startTime,
            endTime: appointment.endTime,
            status: appointment.status,
          },
        });
        if (item.notification) {
          await enqueueOutboxEvent(transaction, {
            eventType: 'notification.email.requested',
            aggregateType: 'APPOINTMENT',
            aggregateId: appointment.id,
            userId: appointment.userId,
            idempotencyKey: createIdempotencyKey('appointment', appointment.id, 'email', item.notification.type),
            payload: { appointmentId: appointment.id, ...item.notification },
          });
        }
      }
    });

    const detailed: AppointmentDetailedView[] = [];
    for (const item of prepared) {
      this.store.appointments.push(item.appointment);
      const saved = await this.findDetailedById(item.appointment.id, userId);
      const view = saved || this.toDetailedView(item.appointment, userId);
      detailed.push(view);
      await this.syncAtendimentoOnCreate(item.appointment, item.serviceName, userId);
    }
    return detailed;
  }

  async update(
    id: string,
    updates: Partial<Appointment>,
    userId?: string,
    options?: {
      resourceName?: string;
      bufferMinutes?: number;
      notification?: AppointmentNotificationInput;
    },
  ): Promise<AppointmentDetailedView | undefined> {
    const mutationId = crypto.randomUUID();
    if (db.isAvailable()) {
      const savedId = await db.transaction(async (transaction) => {
        let ownerFilter = '';
        const ownerParams: unknown[] = [id];
        if (isUuid(userId)) {
          ownerParams.push(userId);
          ownerFilter = ' AND user_id = $2';
        }
        const beforeResult = await transaction.query<{
          id: string; status: string; veterinarianName: string; serviceId: string; startTime: string; endTime: string;
        }>(
          `SELECT id, status, veterinarian_name AS "veterinarianName", service_id AS "serviceId",
                  start_time AS "startTime", end_time AS "endTime"
           FROM appointments WHERE id = $1${ownerFilter} FOR UPDATE`, ownerParams,
        );
        const before = beforeResult.rows[0];
        if (!before) return undefined;

        const nextProfessional = updates.veterinarianName || before.veterinarianName;
        const changedService = updates.serviceId && updates.serviceId !== before.serviceId;
        const nextService = (await transaction.query<{ requiredResource?: string; bufferMinutes: number }>(
          `SELECT required_resource AS "requiredResource", resource_buffer_minutes AS "bufferMinutes"
           FROM clinic_services WHERE id = $1`, [updates.serviceId || before.serviceId],
        )).rows[0];
        const resourceName = options?.resourceName ?? nextService?.requiredResource;
        const bufferMinutes = options?.bufferMinutes ?? nextService?.bufferMinutes ?? 15;
        const schedulingChange = Boolean(updates.startTime || updates.endTime || updates.serviceId || updates.veterinarianName);
        if (schedulingChange) {
          const oldService = changedService
            ? (await transaction.query<{ requiredResource?: string }>(
                'SELECT required_resource AS "requiredResource" FROM clinic_services WHERE id = $1', [before.serviceId],
              )).rows[0]
            : nextService;
          const lockKeys = new Set([
            `professional:${before.veterinarianName.toLowerCase()}`,
            `professional:${nextProfessional.toLowerCase()}`,
          ]);
          if (oldService?.requiredResource) lockKeys.add(`resource:${oldService.requiredResource.toLowerCase()}`);
          if (resourceName) lockKeys.add(`resource:${resourceName.toLowerCase()}`);
          for (const key of [...lockKeys].sort()) {
            await transaction.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [key]);
          }

          const nextStart = updates.startTime || before.startTime;
          const nextEnd = updates.endTime || before.endTime;
          const conflict = await transaction.query<{ id: string }>(
            `SELECT a.id FROM appointments a
             LEFT JOIN clinic_services s ON s.id = a.service_id
             WHERE a.id <> $1 AND UPPER(a.status) <> 'CANCELADO'
               AND ((LOWER(a.veterinarian_name) = LOWER($2)
                     AND $3::timestamptz < a.end_time AND $4::timestamptz > a.start_time)
                 OR ($5::text IS NOT NULL
                     AND LOWER(s.required_resource) = LOWER($5)
                     AND $3::timestamptz < a.end_time + make_interval(mins => COALESCE(s.resource_buffer_minutes, 15))
                     AND $4::timestamptz + make_interval(mins => $6) > a.start_time))
             LIMIT 1`,
            [id, nextProfessional, nextStart, nextEnd, resourceName || null, bufferMinutes],
          );
          if (conflict.rows[0]) {
            throw Object.assign(new Error('O profissional ou recurso necessário já está ocupado neste horário.'), {
              statusCode: 409, code: 'SCHEDULE_CONFLICT', conflict: conflict.rows[0],
            });
          }
        }

        let sql = `UPDATE appointments SET
          client_id = COALESCE($2, client_id), pet_id = COALESCE($3, pet_id),
          service_id = COALESCE($4, service_id), veterinarian_name = COALESCE($5, veterinarian_name),
          start_time = COALESCE($6, start_time), end_time = COALESCE($7, end_time),
          status = COALESCE($8, status), notes = COALESCE($9, notes),
          triage_answers = COALESCE($10::jsonb, triage_answers),
          resource_id = CASE WHEN $11::boolean THEN $12 ELSE resource_id END,
          updated_at = NOW()
          WHERE id = $1`;
        const hasResourceId = Object.prototype.hasOwnProperty.call(updates, 'resourceId');
        const params: unknown[] = [id, updates.clientId ?? null, updates.petId ?? null,
          updates.serviceId ?? null, updates.veterinarianName ?? null, updates.startTime ?? null,
          updates.endTime ?? null, updates.status ?? null, updates.notes !== undefined ? updates.notes : null,
          updates.triageAnswers !== undefined ? JSON.stringify(updates.triageAnswers) : null,
          hasResourceId, hasResourceId ? (updates.resourceId || null) : null];
        if (isUuid(userId)) {
          params.push(userId);
          sql += ` AND user_id = $${params.length}`;
        } else {
          return undefined;
        }
        const updated = await transaction.query<{ id: string; updatedAt: string }>(`${sql} RETURNING id, updated_at AS "updatedAt"`, params);
        if (!updated.rows[0]) return undefined;

        const eventType = updates.status && updates.status !== before.status
          ? 'appointment.status_changed'
          : 'appointment.updated';
        const updatedAt = new Date(updated.rows[0].updatedAt).toISOString();
        await enqueueOutboxEvent(transaction, {
          eventType,
          aggregateType: 'APPOINTMENT',
          aggregateId: id,
          userId,
          idempotencyKey: createIdempotencyKey('appointment', id, eventType, mutationId, updatedAt),
          payload: {
            appointmentId: id,
            status: updates.status || before.status,
            startTime: updates.startTime || before.startTime,
            endTime: updates.endTime || before.endTime,
            veterinarianName: nextProfessional,
            serviceId: updates.serviceId || before.serviceId,
          },
        });
        if (options?.notification) {
          await enqueueOutboxEvent(transaction, {
            eventType: 'notification.email.requested', aggregateType: 'APPOINTMENT', aggregateId: id,
            userId, idempotencyKey: createIdempotencyKey('appointment', id, 'email', options.notification.type, mutationId),
            payload: { appointmentId: id, ...options.notification },
          });
        }
        return id;
      });
      if (!savedId) return undefined;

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
      (a) => a.id === id && (!userId || a.userId === userId),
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
    notification?: AppointmentNotificationInput,
  ): Promise<AppointmentDetailedView | undefined> {
    return this.update(id, { status }, userId, { notification });
  }

  async delete(id: string, userId?: string): Promise<boolean> {
    if (db.isAvailable()) {
      const deleted = await db.transaction(async (transaction) => {
        let ownerFilter = '';
        const params: unknown[] = [id];
        if (isUuid(userId)) {
          params.push(userId);
          ownerFilter = ' AND user_id = $2';
        }
        const selected = await transaction.query<{
          userId?: string; clientId: string; petId: string; serviceId: string; startTime: string; status: string;
        }>(
          `SELECT user_id AS "userId", client_id AS "clientId", pet_id AS "petId", service_id AS "serviceId",
                  start_time AS "startTime", status
           FROM appointments WHERE id = $1${ownerFilter} FOR UPDATE`, params,
        );
        const appointment = selected.rows[0];
        if (!appointment) return false;
        await enqueueOutboxEvent(transaction, {
          eventType: 'appointment.deleted', aggregateType: 'APPOINTMENT', aggregateId: id,
          userId: appointment.userId,
          idempotencyKey: createIdempotencyKey('appointment', id, 'deleted', new Date().toISOString()),
          payload: { appointmentId: id, status: appointment.status, clientId: appointment.clientId,
            petId: appointment.petId, serviceId: appointment.serviceId, startTime: appointment.startTime },
        });
        await transaction.query('DELETE FROM atendimento WHERE id::text = $1 OR appointment_id = $1', [id]);
        await transaction.query(`DELETE FROM appointments WHERE id = $1${ownerFilter}`, params);
        return true;
      });
      if (deleted) {
        this.store.appointments = this.store.appointments.filter((a) => a.id !== id);
        return true;
      }
      return false;
    }

    const index = this.store.appointments.findIndex(
      (a) => a.id === id && (!userId || a.userId === userId),
    );
    if (index === -1) return false;
    this.store.appointments.splice(index, 1);
    return true;
  }

  toDetailedView(appt: Appointment, userId?: string): AppointmentDetailedView {
    const client = this.getClients(userId).find((c) => c.id === appt.clientId);
    const pet = this.getPets(userId).find((p) => p.id === appt.petId);
    const service = this.getServices(userId).find((s) => s.id === appt.serviceId);
    const resource = appt.resourceId
      ? this.store.clinicResources.find((r) => r.id === appt.resourceId && (!userId || r.userId === userId))
      : undefined;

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
      resourceName: resource?.name,
      resourceType: resource?.type,
      resourceOfficeName: resource?.officeName,
    };
  }
}
