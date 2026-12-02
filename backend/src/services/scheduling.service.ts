import crypto from 'node:crypto';
import {
  Appointment,
  AppointmentDetailedView,
  AppointmentStatus,
  CreateAppointmentDTO,
  UpdateAppointmentDTO,
  calculateEndTime,
  hasScheduleConflict,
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
  ): Promise<{ hasConflict: boolean; conflictingWith?: Appointment }> {
    const endTime = calculateEndTime(startTimeIso, durationMinutes);
    const existing = await this.appointmentRepo.findAll(userId);
    return hasScheduleConflict(existing, startTimeIso, endTime, ignoreAppointmentId);
  }

  async createAppointment(
    dto: CreateAppointmentDTO,
    userId?: string,
  ): Promise<{ appointment: AppointmentDetailedView; warning?: string; conflict?: any }> {
    if (!dto.clientId || !dto.petId || !dto.serviceId || !dto.startTime) {
      throw new Error(
        'Campos obrigatórios ausentes: clientId, petId, serviceId e startTime são necessários.',
      );
    }

    if (isNaN(new Date(dto.startTime).getTime())) {
      const err: any = new Error('Data/horário de início inválido.');
      err.statusCode = 400;
      throw err;
    }

    const service = await this.serviceRepo.findById(dto.serviceId, userId);
    if (!service) {
      throw new Error('Serviço clínico não encontrado.');
    }

    const client = await this.clientRepo.findById(dto.clientId, userId);
    if (!client) {
      throw new Error('Cliente tutor não encontrado.');
    }

    const pet = await this.petRepo.findById(dto.petId, userId);
    if (!pet) {
      throw new Error('Animal paciente não encontrado.');
    }

    const duration = dto.durationMinutes || service.durationMinutes;
    if (!Number.isFinite(duration) || duration <= 0 || duration > 480) {
      const err: any = new Error('A duração do atendimento deve estar entre 1 e 480 minutos.');
      err.statusCode = 400;
      throw err;
    }
    const endTime = calculateEndTime(dto.startTime, duration);

    // 1. Verificação de conflitos de horário com aviso INFORMATIVO (não bloqueante)
    const existing = await this.appointmentRepo.findAll(userId);
    const conflictCheck = hasScheduleConflict(existing, dto.startTime, endTime);
    let warning: string | undefined;
    let conflictData: any | undefined;

    if (conflictCheck.hasConflict) {
      warning = 'Alerta Informativo: Existe outro agendamento no mesmo intervalo de horário.';
      conflictData = conflictCheck.conflictingWith;
    }

    const appointmentId = crypto.randomUUID();
    const veterinarianName = dto.veterinarianName || 'Veterinário(a) Clínico';
    const user = dto.createdByUser || 'Recepção (VetCare)';

    // Persistência PostgreSQL (appointments + atendimento) e memória
    const newAppointment: Appointment = {
      id: appointmentId,
      userId,
      clientId: dto.clientId,
      petId: dto.petId,
      serviceId: dto.serviceId,
      veterinarianName,
      startTime: dto.startTime,
      endTime,
      status: 'AGENDADO',
      notes: dto.notes,
      googleSyncStatus: 'SYNCED',
      createdByUser: user,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const saved = await this.appointmentRepo.create(newAppointment, userId, service.name);

    // 4. Auditoria
    this.auditRepo.log({
      action: 'CREATE',
      targetId: appointmentId,
      targetType: 'APPOINTMENT',
      user,
      details: `Agendamento criado para ${pet.name} (Tutor: ${client.name}) em ${formatDateBR(dto.startTime)} às ${formatTimeBR(dto.startTime)}${conflictCheck.hasConflict ? ' [COM CONFLITO REGISTRADO]' : ''}`,
    });

    // 5. Notificação por E-mail
    if (client.email) {
      this.notificationService.sendConfirmation(
        appointmentId,
        client.email,
        client.name,
        `Pet: ${pet.name}\nServiço: ${service.name}\nData: ${formatDateBR(dto.startTime)} às ${formatTimeBR(dto.startTime)}\nVeterinário: ${veterinarianName}`,
      );
    }

    return {
      appointment: saved,
      warning,
      conflict: conflictData,
    };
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
    let warning: string | undefined;
    let conflictData: any | undefined;

    if (dto.startTime || dto.durationMinutes) {
      const service = await this.serviceRepo.findById(dto.serviceId || existing.serviceId, userId);
      const duration = dto.durationMinutes || (service ? service.durationMinutes : 30);
      endTime = calculateEndTime(startTime, duration);

      // Verificação de conflito informativo ignorando a si próprio
      const existingAll = await this.appointmentRepo.findAll(userId);
      const conflictCheck = hasScheduleConflict(existingAll, startTime, endTime, id);
      if (conflictCheck.hasConflict) {
        warning = 'Alerta Informativo: Existe outro agendamento no mesmo intervalo de horário.';
        conflictData = conflictCheck.conflictingWith;
      }
    }

    const updated = await this.appointmentRepo.update(
      id,
      {
        ...dto,
        startTime,
        endTime,
      },
      userId,
    );

    if (!updated) {
      throw new Error('Falha ao atualizar agendamento.');
    }

    const user = dto.updatedByUser || 'Recepção (VetCare)';
    this.auditRepo.log({
      action: 'RESCHEDULE',
      targetId: id,
      targetType: 'APPOINTMENT',
      user,
      details: `Agendamento ${id} alterado. Início: ${formatDateBR(startTime)} às ${formatTimeBR(startTime)}`,
    });

    if (dto.startTime && updated.clientEmail && updated.clientEmail !== '-') {
      this.notificationService.sendUpdate(
        id,
        updated.clientEmail,
        updated.clientName,
        `Pet: ${updated.petName}\nServiço: ${updated.serviceName}\nNovo horário: ${formatDateBR(startTime)} às ${formatTimeBR(startTime)}\nVeterinário: ${updated.veterinarianName}`,
      );
    }

    return {
      appointment: updated,
      warning,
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

    const updated = await this.appointmentRepo.updateStatus(id, newStatus, userId);
    if (!updated) {
      throw new Error('Falha ao atualizar agendamento.');
    }

    this.auditRepo.log({
      action: newStatus === 'CANCELADO' ? 'CANCEL' : 'UPDATE_STATUS',
      targetId: id,
      targetType: 'APPOINTMENT',
      user,
      details: `Situação do agendamento alterada de ${existing.status} para ${newStatus}`,
    });

    // Notificação E-mail Tutor
    if (updated.clientEmail && updated.clientEmail !== '-') {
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
      action: 'CANCEL',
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
