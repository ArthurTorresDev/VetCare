import { NextFunction, Request, Response } from 'express';
import { SchedulingService } from '../services/scheduling.service.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';

export class AppointmentController {
  private service: SchedulingService;

  constructor(service = new SchedulingService()) {
    this.service = service;
  }

  getTriage = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const serviceId = String(req.query.serviceId || '');
      if (!serviceId) return res.status(400).json({ error: 'serviceId é obrigatório.' });
      res.json(await this.service.getTriageForService(serviceId, userId));
    } catch (err) {
      next(err);
    }
  };

  list = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const { status, date, serviceId, clientId, petId } = req.query;
      const list = await this.service.listAppointments(
        {
          status: typeof status === 'string' ? status : undefined,
          date: typeof date === 'string' ? date : undefined,
          serviceId: typeof serviceId === 'string' ? serviceId : undefined,
          clientId: typeof clientId === 'string' ? clientId : undefined,
          petId: typeof petId === 'string' ? petId : undefined,
        },
        userId,
      );
      res.json(list);
    } catch (err) {
      next(err);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const id = String(req.params.id);
      const appt = await this.service.getAppointmentById(id, userId);
      if (!appt) {
        return res.status(404).json({ error: 'Agendamento não encontrado.' });
      }
      res.json(appt);
    } catch (err) {
      next(err);
    }
  };

  getKPIStats = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const stats = await this.service.getKPIStats(userId);
      res.json(stats);
    } catch (err) {
      next(err);
    }
  };

  checkConflict = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const { startTime, durationMinutes, ignoreAppointmentId, serviceId, veterinarianName } = req.query;
      if (!startTime) {
        return res.status(400).json({ error: 'startTime é obrigatório para checar conflitos.' });
      }
      const duration = Number(durationMinutes) || 30;
      const result = await this.service.checkConflict(
        String(startTime),
        duration,
        ignoreAppointmentId ? String(ignoreAppointmentId) : undefined,
        userId,
        serviceId ? String(serviceId) : undefined,
        veterinarianName ? String(veterinarianName) : undefined,
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response) => {
    const currentUser = (req as AuthenticatedRequest).user;
    const userId = currentUser?.id;
    try {
      const result = await this.service.createAppointment({
        ...req.body,
        createdByUser: currentUser?.name || currentUser?.email,
      }, userId);
      res.status(201).json({
        ...result.appointment,
        appointments: result.appointments,
      });
    } catch (err: any) {
      const status = err.statusCode || 400;
      res.status(status).json({
        error: err.message || 'Erro ao processar agendamento',
        code: err.code,
        emergencyContact: err.emergencyContact,
        conflict: err.conflict,
      });
    }
  };

  update = async (req: Request, res: Response) => {
    const currentUser = (req as AuthenticatedRequest).user;
    const userId = currentUser?.id;
    const id = String(req.params.id);
    try {
      const result = await this.service.updateAppointment(id, {
        ...req.body,
        updatedByUser: currentUser?.name || currentUser?.email,
      }, userId);
      res.json({
        ...result.appointment,
        warning: result.warning,
        conflict: result.conflict,
      });
    } catch (err: any) {
      const statusCode = err.statusCode || 400;
      res.status(statusCode).json({
        error: err.message || 'Erro ao atualizar agendamento',
        code: err.code,
        conflict: err.conflict,
      });
    }
  };

  updateStatus = async (req: Request, res: Response) => {
    const currentUser = (req as AuthenticatedRequest).user;
    const userId = currentUser?.id;
    const id = String(req.params.id);
    const { status } = req.body;

    const validStatuses = [
      'AGENDADO',
      'CONFIRMADO',
      'EM_ATENDIMENTO',
      'CONCLUIDO',
      'CANCELADO',
      'NAO_COMPARECEU',
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        error: `Status inválido. Permitidos: ${validStatuses.join(', ')}`,
      });
    }

    try {
      const updated = await this.service.updateAppointmentStatus(
        id,
        status,
        currentUser?.name || currentUser?.email || 'Usuário autenticado',
        userId,
      );
      res.json(updated);
    } catch (err: any) {
      const statusCode = err.statusCode || 500;
      res.status(statusCode).json({ error: err.message });
    }
  };

  delete = async (req: Request, res: Response) => {
    const currentUser = (req as AuthenticatedRequest).user;
    const userId = currentUser?.id;
    const id = String(req.params.id);
    try {
      await this.service.deleteAppointment(id, currentUser?.name || currentUser?.email, userId);
      res.json({ message: 'Agendamento excluído permanentemente com sucesso.', id });
    } catch (err: any) {
      const statusCode = err.statusCode || 500;
      res.status(statusCode).json({ error: err.message });
    }
  };

  exportXml = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const xml = await this.service.exportAppointmentsXml(userId);
      res.header('Content-Type', 'application/xml');
      res.header(
        'Content-Disposition',
        'attachment; filename="relatorio_agendamentos_vetcare.xml"',
      );
      res.send(xml);
    } catch (err) {
      next(err);
    }
  };
}
