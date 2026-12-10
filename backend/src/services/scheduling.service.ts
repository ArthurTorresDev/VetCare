import crypto from 'node:crypto';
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

  async exportAppointmentsXml(userId?: string): Promise<string> {
    const appointments = await this.appointmentRepo.findAllDetailed(userId);
    return generateAppointmentsXml(appointments);
  }
}
