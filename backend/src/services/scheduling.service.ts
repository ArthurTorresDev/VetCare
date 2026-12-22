import crypto from 'node:crypto';
import ExcelJS from 'exceljs';
import {
  Appointment,
  AppointmentDetailedView,
  AppointmentStatus,
  CreateAppointmentDTO,
  UpdateAppointmentDTO,
  calculateEndTime,
  formatDateBR,
  formatTimeBR,
  generateAppointmentsXml,
  calculateAppointmentStats,
  AppointmentKPIStats,
} from '@vetcare/shared';
import { AppointmentRepository } from '../repositories/appointment.repository.js';
import { ClientRepository } from '../repositories/client.repository.js';
import { PetRepository } from '../repositories/pet.repository.js';
import { ServiceRepository } from '../repositories/service.repository.js';
import { AuditRepository } from '../repositories/audit.repository.js';
import { NotificationService } from './notification.service.js';
import { triageService } from './triage.service.js';
import { db } from '../database/db.js';
import type { AppointmentNotificationInput } from '../repositories/appointment.repository.js';

export class SchedulingService {
  private appointmentRepo: AppointmentRepository;
  private clientRepo: ClientRepository;
  private petRepo: PetRepository;
  private serviceRepo: ServiceRepository;
  private auditRepo: AuditRepository;
  private notificationService: NotificationService;

  constructor(
    appointmentRepo = new AppointmentRepository(),
    clientRepo = new ClientRepository(),
    petRepo = new PetRepository(),
    serviceRepo = new ServiceRepository(),
    auditRepo = new AuditRepository(),
    notificationService = new NotificationService(),
  ) {
    this.appointmentRepo = appointmentRepo;
    this.clientRepo = clientRepo;
    this.petRepo = petRepo;
    this.serviceRepo = serviceRepo;
    this.auditRepo = auditRepo;
    this.notificationService = notificationService;
  }

  async listAppointments(
    filters?: {
      status?: string;
      date?: string;
      serviceId?: string;
      clientId?: string;
      petId?: string;
    },
    userId?: string,
  ): Promise<AppointmentDetailedView[]> {
    let list = await this.appointmentRepo.findAllDetailed(userId);

    if (filters?.status && filters.status !== 'TODOS') {
      list = list.filter((a) => a.status === filters.status);
    }

    if (filters?.date) {
      list = list.filter((a) => a.startTime.startsWith(filters.date!));
    }

    if (filters?.serviceId && filters.serviceId !== 'TODOS') {
      list = list.filter((a) => a.serviceId === filters.serviceId);
    }

    if (filters?.clientId) {
      list = list.filter((a) => a.clientId === filters.clientId);
    }

    if (filters?.petId) {
      list = list.filter((a) => a.petId === filters.petId);
    }

    list.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    return list;
  }

  async getAppointmentById(id: string, userId?: string): Promise<AppointmentDetailedView | undefined> {
    return this.appointmentRepo.findDetailedById(id, userId);
  }

  async getKPIStats(userId?: string): Promise<AppointmentKPIStats> {
    const all = await this.appointmentRepo.findAllDetailed(userId);
    return calculateAppointmentStats(all);
  }

  /**
   * Checa conflito de horário sem bloquear o salvamento.
   * Retorna objeto com informações de sobreposição caso exista.
   */
  async checkConflict(
    startTimeIso: string,
    durationMinutes: number,
    ignoreAppointmentId?: string,
    userId?: string,
    serviceId?: string,
    veterinarianName?: string,
  ): Promise<{ hasConflict: boolean; conflictingWith?: Appointment }> {
    const endTime = calculateEndTime(startTimeIso, durationMinutes);
    const [existing, allServices] = await Promise.all([
      this.appointmentRepo.findAll(userId),
      this.serviceRepo.findAll(false, userId),
    ]);
    const serviceMap = new Map(allServices.map((service) => [service.id, service]));
    const requestedService = serviceId ? serviceMap.get(serviceId) : undefined;
    const requestedStart = new Date(startTimeIso).getTime();
    const requestedEnd = new Date(endTime).getTime();
    for (const appointment of existing) {
      if (appointment.id === ignoreAppointmentId || appointment.status === 'CANCELADO') continue;
      const sameProfessional = veterinarianName && appointment.veterinarianName.toLowerCase() === veterinarianName.toLowerCase();
      const bookedService = serviceMap.get(appointment.serviceId);
      const sharesResource = Boolean(requestedService?.requiredResource && bookedService?.requiredResource &&
        requestedService.requiredResource.toLowerCase() === bookedService.requiredResource.toLowerCase());
      const bookedStart = new Date(appointment.startTime).getTime();
      const bookedEnd = new Date(appointment.endTime).getTime();
      const professionalCollision = sameProfessional && requestedStart < bookedEnd && requestedEnd > bookedStart;
      const requestedBuffer = requestedService?.resourceBufferMinutes ?? 15;
      const bookedBuffer = bookedService?.resourceBufferMinutes ?? 15;
      const resourceCollision = sharesResource &&
        requestedStart < bookedEnd + bookedBuffer * 60_000 &&
        requestedEnd + requestedBuffer * 60_000 > bookedStart;
      if (professionalCollision || resourceCollision) return { hasConflict: true, conflictingWith: appointment };
    }
    return { hasConflict: false };
  }

  async getTriageForService(serviceId: string, userId?: string) {
    const service = await this.serviceRepo.findById(serviceId, userId);
    if (!service) {
      const error: any = new Error('Serviço clínico não encontrado.');
      error.statusCode = 404;
      throw error;
    }
    return triageService.forService(service);
  }

  async createAppointment(
    dto: CreateAppointmentDTO,
    userId?: string,
  ): Promise<{ appointment: AppointmentDetailedView; appointments: AppointmentDetailedView[] }> {
    if (!dto.clientId || !dto.startTime || (!dto.serviceId && !dto.patients?.length)) {
      throw Object.assign(new Error('Tutor, serviço e horário de início são obrigatórios.'), { statusCode: 400 });
    }
    const startTimestamp = new Date(dto.startTime).getTime();
    if (!Number.isFinite(startTimestamp)) {
      throw Object.assign(new Error('Data/horário de início inválido.'), { statusCode: 400 });
    }
    const client = await this.clientRepo.findById(dto.clientId, userId);
    if (!client) throw Object.assign(new Error('Cliente tutor não encontrado.'), { statusCode: 404 });

    const bookingRequests = dto.patients?.length
      ? dto.patients
      : (dto.petIds?.length ? dto.petIds : [dto.petId || '']).map((petId) => ({ petId, serviceId: dto.serviceId }));
    if (bookingRequests.some((booking) => !booking.petId || !booking.serviceId)) {
      throw Object.assign(new Error('Selecione pelo menos um pet e um serviço.'), { statusCode: 400 });
    }

    const veterinarianName = dto.veterinarianName || 'Veterinário(a) Clínico';
    const actor = dto.createdByUser || 'Recepção (VetCare)';
    let cursor = startTimestamp;
    const requests: {
      appointment: Appointment;
      petName: string;
      serviceName: string;
      resourceName?: string;
      bufferMinutes: number;
      notification?: { type: 'CONFIRMACAO'; recipientEmail: string; recipientName: string; subject: string; body: string };
    }[] = [];
    let totalDuration = 0;
    for (const booking of bookingRequests) {
      const [pet, service] = await Promise.all([
        this.petRepo.findById(booking.petId, userId),
        this.serviceRepo.findById(booking.serviceId, userId),
      ]);
      if (!pet || pet.clientId !== client.id) {
        throw Object.assign(new Error('Um dos pets selecionados não pertence a este tutor.'), { statusCode: 400 });
      }
      if (!service || service.isActive === false) {
        throw Object.assign(new Error('Um dos serviços selecionados está indisponível.'), { statusCode: 400 });
      }
      const duration =
        dto.durationMinutes !== undefined && bookingRequests.length === 1
          ? dto.durationMinutes
          : service.durationMinutes;
      const isEmergencyService = service.category === 'EMERGENCIA';
      if (!Number.isFinite(duration) || duration < 0 || (!isEmergencyService && duration > 480)) {
        throw Object.assign(
          new Error(
            isEmergencyService
              ? 'A duração do atendimento de emergência deve ser maior ou igual a 0.'
              : 'A duração de cada atendimento deve estar entre 0 e 480 minutos.',
          ),
          { statusCode: 400 },
        );
      }
      totalDuration += duration;
      if (!isEmergencyService && totalDuration > 480) {
        throw Object.assign(new Error('A visita conjunta não pode exceder 8 horas de atendimento.'), { statusCode: 400 });
      }
      const itemStart = new Date(cursor).toISOString();
      const itemEndMs = cursor + duration * 60_000;
      const appointment: Appointment = {
        id: crypto.randomUUID(), userId, clientId: client.id, petId: pet.id, serviceId: service.id,
        resourceId: dto.resourceId || undefined,
        veterinarianName, startTime: itemStart, endTime: new Date(itemEndMs).toISOString(),
        status: isEmergencyService ? 'EM_ATENDIMENTO' : 'AGENDADO', notes: dto.notes, triageAnswers: dto.triageAnswers,
        googleSyncStatus: 'SYNCED', createdByUser: actor,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      };
      requests.push({ appointment, petName: pet.name, serviceName: service.name,
        resourceName: service.requiredResource, bufferMinutes: service.resourceBufferMinutes ?? 15,
        notification: client.email && client.email.includes('@') ? {
          type: 'CONFIRMACAO', recipientEmail: client.email, recipientName: client.name,
          subject: 'Confirmação de agendamento veterinário',
          body: `Olá ${client.name},\n\nSeu atendimento foi agendado.\nPet: ${pet.name}\nServiço: ${service.name}\nData: ${formatDateBR(itemStart)} às ${formatTimeBR(itemStart)}\nProfissional: ${veterinarianName}`,
        } : undefined,
      });
      cursor = itemEndMs + (service.requiredResource ? (service.resourceBufferMinutes ?? 15) * 60_000 : 0);
    }

    const saved = await this.appointmentRepo.createBatch(
      requests.map(({ appointment, serviceName, resourceName, bufferMinutes, notification }) => ({
        appointment, serviceName, resourceName, bufferMinutes, notification,
      })),
      userId,
    );
    for (let index = 0; index < saved.length; index += 1) {
      const request = requests[index];
      const appt = saved[index];
      this.auditRepo.log({
        userId,
        action: 'CREATE', targetId: appt.id, targetType: 'APPOINTMENT', user: actor,
        details: `Agendamento criado para ${request.petName} (Tutor: ${client.name}) em ${formatDateBR(appt.startTime)} às ${formatTimeBR(appt.startTime)}.`,
      });
      if (client.email && !db.isAvailable()) {
        this.notificationService.sendConfirmation(appt.id, client.email, client.name,
          `Pet: ${request.petName}\nServiço: ${request.serviceName}\nData: ${formatDateBR(appt.startTime)} às ${formatTimeBR(appt.startTime)}\nVeterinário: ${veterinarianName}`);
      }
    }
    return { appointment: saved[0], appointments: saved };
  }

  async updateAppointment(
    id: string,
    dto: UpdateAppointmentDTO,
    userId?: string,
  ): Promise<{ appointment: AppointmentDetailedView; warning?: string; conflict?: any }> {
    const existing = await this.appointmentRepo.findById(id, userId);
    if (!existing) {
      const err: any = new Error('Agendamento não encontrado.');
      err.statusCode = 404;
      throw err;
    }

    if (existing.status === 'CONCLUIDO') {
      const err: any = new Error('Consultas já finalizadas (Concluído) não podem ser editadas.');
      err.statusCode = 400;
      throw err;
    }

    const startTime = dto.startTime || existing.startTime;
    let endTime = existing.endTime;
    let conflictData: any | undefined;
    const service = await this.serviceRepo.findById(dto.serviceId || existing.serviceId, userId);

    if (dto.startTime || dto.durationMinutes || dto.serviceId || dto.veterinarianName) {
      const duration = dto.durationMinutes || (service ? service.durationMinutes : 30);
      endTime = calculateEndTime(startTime, duration);

      const conflictCheck = await this.checkConflict(
        startTime,
        duration,
        id,
        userId,
        dto.serviceId || existing.serviceId,
        dto.veterinarianName || existing.veterinarianName,
      );
      if (conflictCheck.hasConflict) {
        const error: any = new Error('O profissional ou recurso necessário já está ocupado neste horário.');
        error.statusCode = 409;
        error.code = 'SCHEDULE_CONFLICT';
        conflictData = conflictCheck.conflictingWith;
        error.conflict = conflictData;
        throw error;
      }
    }

    const existingDetailed = await this.appointmentRepo.findDetailedById(id, userId);
    const updateNotification: AppointmentNotificationInput | undefined =
      dto.startTime && existingDetailed?.clientEmail && existingDetailed.clientEmail !== '-'
        ? {
            type: 'ALTERACAO',
            recipientEmail: existingDetailed.clientEmail,
            recipientName: existingDetailed.clientName,
            subject: 'Alteração de agendamento veterinário',
            body: `Olá ${existingDetailed.clientName},\n\nO atendimento de ${existingDetailed.petName} foi reagendado.\nServiço: ${service?.name || existing.serviceId}\nNova data: ${formatDateBR(startTime)} às ${formatTimeBR(startTime)}\nProfissional: ${dto.veterinarianName || existing.veterinarianName}`,
          }
        : undefined;
    const updated = await this.appointmentRepo.update(
      id,
      {
        ...dto,
        startTime,
        endTime,
      },
      userId,
      { resourceName: service?.requiredResource, bufferMinutes: service?.resourceBufferMinutes ?? 15, notification: updateNotification },
    );

    if (!updated) {
      throw new Error('Falha ao atualizar agendamento.');
    }

    const user = dto.updatedByUser || 'Recepção (VetCare)';
    this.auditRepo.log({
      userId,
      action: 'RESCHEDULE',
      targetId: id,
      targetType: 'APPOINTMENT',
      user,
      details: `Agendamento ${id} alterado. Início: ${formatDateBR(startTime)} às ${formatTimeBR(startTime)}`,
    });

    if (!db.isAvailable() && dto.startTime && updated.clientEmail && updated.clientEmail !== '-') {
      this.notificationService.sendUpdate(
        id,
        updated.clientEmail,
        updated.clientName,
        `Pet: ${updated.petName}\nServiço: ${updated.serviceName}\nNovo horário: ${formatDateBR(startTime)} às ${formatTimeBR(startTime)}\nVeterinário: ${updated.veterinarianName}`,
      );
    }

    return {
      appointment: updated,
      conflict: conflictData,
    };
  }

  async updateAppointmentStatus(
    id: string,
    newStatus: AppointmentStatus,
    user = 'Recepção (VetCare)',
    userId?: string,
  ): Promise<AppointmentDetailedView> {
    const existing = await this.appointmentRepo.findDetailedById(id, userId);
    if (!existing) {
      const err: any = new Error('Agendamento não encontrado.');
      err.statusCode = 404;
      throw err;
    }

    if (existing.status === 'CONCLUIDO' && newStatus !== 'CONCLUIDO') {
      const err: any = new Error('Atendimento já concluído não pode ter a situação alterada.');
      err.statusCode = 400;
      throw err;
    }

    if (
      existing.status === 'CANCELADO' &&
      (newStatus === 'EM_ATENDIMENTO' || newStatus === 'CONCLUIDO')
    ) {
      const err: any = new Error(
        'Não é possível iniciar ou concluir um agendamento cancelado. Reagende-o primeiro.',
      );
      err.statusCode = 400;
      throw err;
    }

    const statusNotification: AppointmentNotificationInput | undefined =
      existing.clientEmail && existing.clientEmail !== '-'
        ? {
            type: newStatus === 'CANCELADO' ? 'CANCELAMENTO' : 'ALTERACAO',
            recipientEmail: existing.clientEmail,
            recipientName: existing.clientName,
            subject: newStatus === 'CANCELADO' ? 'Cancelamento de atendimento veterinário' : 'Atualização de atendimento veterinário',
            body: `Olá ${existing.clientName},\n\nSituação do atendimento: ${newStatus}.\nPet: ${existing.petName}\nData: ${formatDateBR(existing.startTime)} às ${formatTimeBR(existing.startTime)}.`,
          }
        : undefined;
    const updated = await this.appointmentRepo.updateStatus(id, newStatus, userId, statusNotification);
    if (!updated) {
      throw new Error('Falha ao atualizar agendamento.');
    }

    this.auditRepo.log({
      userId,
      action: newStatus === 'CANCELADO' ? 'CANCEL' : 'UPDATE_STATUS',
      targetId: id,
      targetType: 'APPOINTMENT',
      user,
      details: `Situação do agendamento alterada de ${existing.status} para ${newStatus}`,
    });

    // Notificação E-mail Tutor
    if (!db.isAvailable() && updated.clientEmail && updated.clientEmail !== '-') {
      if (newStatus === 'CANCELADO') {
        this.notificationService.sendCancellation(
          id,
          updated.clientEmail,
          updated.clientName,
          `Atendimento para ${updated.petName} agendado para ${formatDateBR(updated.startTime)} às ${formatTimeBR(updated.startTime)}.`,
        );
      } else {
        this.notificationService.sendUpdate(
          id,
          updated.clientEmail,
          updated.clientName,
          `Situação atual: ${newStatus}\nPet: ${updated.petName}\nData: ${formatDateBR(updated.startTime)} às ${formatTimeBR(updated.startTime)}.`,
        );
      }
    }

    return updated;
  }

  async cancelAppointment(
    id: string,
    user = 'Recepção (VetCare)',
    userId?: string,
  ): Promise<AppointmentDetailedView> {
    return await this.updateAppointmentStatus(id, 'CANCELADO', user, userId);
  }

  async deleteAppointment(
    id: string,
    user = 'Recepção (VetCare)',
    userId?: string,
  ): Promise<{ id: string }> {
    const existing = await this.appointmentRepo.findDetailedById(id, userId);
    if (!existing) {
      const err: any = new Error('Agendamento não encontrado.');
      err.statusCode = 404;
      throw err;
    }

    const deleted = await this.appointmentRepo.delete(id, userId);
    if (!deleted) {
      throw new Error('Falha ao excluir agendamento.');
    }

    this.auditRepo.log({
      userId,
      action: 'DELETE',
      targetId: id,
      targetType: 'APPOINTMENT',
      user,
      details: `Agendamento de ${existing.petName} (${formatDateBR(existing.startTime)} às ${formatTimeBR(existing.startTime)}) excluído permanentemente.`,
    });

    return { id };
  }

  async getFilteredDetailedForExport(
    userId: string | undefined,
    filters?: {
      startDate?: string;
      endDate?: string;
      veterinarian?: string;
      serviceId?: string;
      status?: string;
    },
  ) {
    const appointments = await this.appointmentRepo.findAllDetailed(userId);
    if (!filters) return appointments;

    return appointments.filter((appt) => {
      const startMs = new Date(appt.startTime).getTime();
      if (filters.startDate) {
        const minMs = new Date(`${filters.startDate}T00:00:00`).getTime();
        if (!Number.isNaN(minMs) && startMs < minMs) return false;
      }
      if (filters.endDate) {
        const maxMs = new Date(`${filters.endDate}T23:59:59.999`).getTime();
        if (!Number.isNaN(maxMs) && startMs > maxMs) return false;
      }
      if (
        filters.veterinarian &&
        filters.veterinarian !== 'TODOS' &&
        appt.veterinarianName.toLowerCase() !== filters.veterinarian.toLowerCase()
      ) {
        return false;
      }
      if (filters.serviceId && filters.serviceId !== 'TODOS' && appt.serviceId !== filters.serviceId) {
        return false;
      }
      if (filters.status && filters.status !== 'TODOS' && appt.status !== filters.status) {
        return false;
      }
      return true;
    });
  }

  async exportAppointmentsXml(
    userId?: string,
    filters?: {
      startDate?: string;
      endDate?: string;
      veterinarian?: string;
      serviceId?: string;
      status?: string;
    },
  ): Promise<string> {
    const appointments = await this.getFilteredDetailedForExport(userId, filters);
    return generateAppointmentsXml(appointments);
  }

  async exportAppointmentsCsv(
    userId?: string,
    filters?: {
      startDate?: string;
      endDate?: string;
      veterinarian?: string;
      serviceId?: string;
      status?: string;
      columns?: string[];
    },
  ): Promise<string> {
    const appointments = (await this.getFilteredDetailedForExport(userId, filters)).sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
    );
    const availableColumns: Record<string, { label: string; value: (a: any) => string }> = {
      dataHora: {
        label: 'Data/Hora',
        value: (a) => new Date(a.startTime).toLocaleString('pt-BR'),
      },
      pet: { label: 'Pet', value: (a) => a.petName || '' },
      tutor: { label: 'Tutor', value: (a) => a.clientName || '' },
      veterinario: { label: 'Veterinário', value: (a) => a.veterinarianName || '' },
      servico: { label: 'Serviço', value: (a) => a.serviceName || '' },
      status: { label: 'Situação', value: (a) => a.status || '' },
      valor: {
        label: 'Valor (R$)',
        value: (a) => {
          const price = Number(a.servicePrice || 0);
          return Number.isInteger(price) ? String(price) : price.toFixed(2).replace('.', ',');
        },
      },
      observacoes: { label: 'Observações', value: (a) => a.notes || '' },
    };

    const requestedCols =
      filters?.columns && filters.columns.length > 0
        ? filters.columns.filter((c) => c in availableColumns)
        : Object.keys(availableColumns);
    const cols = requestedCols.length > 0 ? requestedCols : Object.keys(availableColumns);

    const escapeCsv = (val: string) => {
      const normalized = String(val ?? '').replace(/\r?\n/g, ' ');
      if (normalized === '') return '';
      if (/^\d+(,\d+)?$/.test(normalized)) return normalized;
      return `"${normalized.replace(/"/g, '""')}"`;
    };

    const header = cols.map((c) => escapeCsv(availableColumns[c].label)).join(';');
    const rows = appointments.map((appt) =>
      cols.map((c) => escapeCsv(availableColumns[c].value(appt))).join(';'),
    );

    const valorIdx = cols.indexOf('valor');
    if (valorIdx !== -1) {
      const totalValue = appointments.reduce(
        (sum, appt) => sum + Number(appt.servicePrice || 0),
        0,
      );
      const formattedTotal = Number.isInteger(totalValue)
        ? String(totalValue)
        : totalValue.toFixed(2).replace('.', ',');

      const totalRow = cols.map((_, idx) => {
        if (idx === valorIdx) return formattedTotal;
        if (idx === Math.max(0, valorIdx - 1)) return 'Total:';
        return '';
      });
      rows.push(totalRow.join(';'));
    }

    return `\uFEFF${[header, ...rows].join('\n')}`;
  }

  async exportAppointmentsXlsx(
    userId?: string,
    filters?: {
      startDate?: string;
      endDate?: string;
      veterinarian?: string;
      serviceId?: string;
      status?: string;
      columns?: string[];
    },
  ): Promise<Buffer> {
    const appointments = (await this.getFilteredDetailedForExport(userId, filters)).sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
    );

    const availableColumns: Record<string, { label: string; width: number; value: (a: any) => string | number }> = {
      dataHora: {
        label: 'Data/Hora',
        width: 22,
        value: (a) => new Date(a.startTime).toLocaleString('pt-BR'),
      },
      pet: { label: 'Pet', width: 16, value: (a) => a.petName || '' },
      tutor: { label: 'Tutor', width: 24, value: (a) => a.clientName || '' },
      veterinario: { label: 'Veterinário', width: 42, value: (a) => a.veterinarianName || '' },
      servico: { label: 'Serviço', width: 28, value: (a) => a.serviceName || '' },
      status: { label: 'Situação', width: 18, value: (a) => a.status || '' },
      valor: {
        label: 'Valor (R$)',
        width: 14,
        value: (a) => Number(a.servicePrice || 0),
      },
      observacoes: { label: 'Observações', width: 28, value: (a) => a.notes || '' },
    };

    const requestedCols =
      filters?.columns && filters.columns.length > 0
        ? filters.columns.filter((c) => c in availableColumns)
        : Object.keys(availableColumns);
    const cols = requestedCols.length > 0 ? requestedCols : Object.keys(availableColumns);

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Agendamentos');

    sheet.columns = cols.map((key) => ({
      header: availableColumns[key].label,
      key,
      width: availableColumns[key].width,
    }));

    const thinBorder: Partial<ExcelJS.Borders> = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };

    const headerRow = sheet.getRow(1);
    headerRow.height = 22;
    headerRow.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF000000' } };
      cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = thinBorder;
    });

    const statusStyles: Record<string, { bg: string; fg: string }> = {
      AGENDADO: { bg: 'FFFEF9C3', fg: 'FF713F12' },
      CONFIRMADO: { bg: 'FFE0F2FE', fg: 'FF075985' },
      EM_ATENDIMENTO: { bg: 'FFFEF3C7', fg: 'FF92400E' },
      CONCLUIDO: { bg: 'FFDCFCE7', fg: 'FF166534' },
      CANCELADO: { bg: 'FFFEE2E2', fg: 'FF991B1B' },
      NAO_COMPARECEU: { bg: 'FFFFEDD5', fg: 'FF9A3412' },
    };

    const statusColIdx = cols.indexOf('status') + 1;

    for (const appt of appointments) {
      const rowData: Record<string, string | number> = {};
      for (const key of cols) {
        rowData[key] = availableColumns[key].value(appt);
      }
      const row = sheet.addRow(rowData);
      row.height = 19;
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.font = { name: 'Calibri', size: 11, color: { argb: 'FF0F172A' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = thinBorder;

        if (colNumber === statusColIdx) {
          const st = statusStyles[String(appt.status || '')];
          if (st) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: st.bg } };
            cell.font = { name: 'Calibri', size: 11, bold: false, color: { argb: st.fg } };
          }
        }
      });
    }

    const valorIdx = cols.indexOf('valor');
    if (valorIdx !== -1) {
      const totalValue = appointments.reduce(
        (sum, appt) => sum + Number(appt.servicePrice || 0),
        0,
      );
      const totalRowData: Record<string, string | number> = {};
      if (valorIdx > 0) {
        totalRowData[cols[valorIdx - 1]] = 'Total:';
      }
      totalRowData.valor = totalValue;
      const totalRow = sheet.addRow(totalRowData);
      totalRow.height = 20;
      totalRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.border = thinBorder;
        cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };
        if (colNumber === valorIdx + 1) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        } else if (colNumber === valorIdx) {
          cell.alignment = { vertical: 'middle', horizontal: 'right' };
        }
      });
    }

    if (cols.length > 0) {
      sheet.autoFilter = {
        from: { row: 1, column: 1 },
        to: { row: 1, column: cols.length },
      };
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
}
