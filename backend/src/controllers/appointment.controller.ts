import { Request, Response } from 'express';
import { SchedulingService } from '../services/scheduling.service.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';

export class AppointmentController {
  private service: SchedulingService;

  constructor(service = new SchedulingService()) {
    this.service = service;
  }

  list = async (req: Request, res: Response) => {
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
  };

  getById = async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).user?.id;
    const id = String(req.params.id);
    const appt = await this.service.getAppointmentById(id, userId);
    if (!appt) {
      return res.status(404).json({ error: 'Agendamento não encontrado.' });
    }
    res.json(appt);
  };

  getKPIStats = async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).user?.id;
    const stats = await this.service.getKPIStats(userId);
    res.json(stats);
  };

  checkConflict = async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).user?.id;
    const { startTime, durationMinutes, ignoreAppointmentId } = req.query;
    if (!startTime) {
      return res.status(400).json({ error: 'startTime é obrigatório para checar conflitos.' });
    }
    const duration = Number(durationMinutes) || 30;
    const result = await this.service.checkConflict(
      String(startTime),
      duration,
      ignoreAppointmentId ? String(ignoreAppointmentId) : undefined,
      userId,
    );
    res.json(result);
  };

  create = async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).user?.id;
    try {
      const result = await this.service.createAppointment(req.body, userId);
      res.status(201).json({
        ...result.appointment,
        warning: result.warning,
        conflict: result.conflict,
      });
    } catch (err: any) {
      const status = err.statusCode || 400;
      res.status(status).json({
        error: err.message || 'Erro ao processar agendamento',
      });
    }
  };

  update = async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).user?.id;
    const id = String(req.params.id);
    try {
      const result = await this.service.updateAppointment(id, req.body, userId);
      res.json({
        ...result.appointment,
        warning: result.warning,
        conflict: result.conflict,
      });
    } catch (err: any) {
      const statusCode = err.statusCode || 400;
      res.status(statusCode).json({
        error: err.message || 'Erro ao atualizar agendamento',
      });
    }
  };

  updateStatus = async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).user?.id;
    const id = String(req.params.id);
    const { status, user } = req.body;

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
      const updated = await this.service.updateAppointmentStatus(id, status, user, userId);
      res.json(updated);
    } catch (err: any) {
      const statusCode = err.statusCode || 500;
      res.status(statusCode).json({ error: err.message });
    }
  };

  delete = async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).user?.id;
    const id = String(req.params.id);
    try {
      const cancelled = await this.service.cancelAppointment(id, undefined, userId);
      res.json({ message: 'Agendamento cancelado com sucesso.', appointment: cancelled });
    } catch (err: any) {
      const statusCode = err.statusCode || 500;
      res.status(statusCode).json({ error: err.message });
    }
  };

  exportXml = async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).user?.id;
    const xml = await this.service.exportAppointmentsXml(userId);
    res.header('Content-Type', 'application/xml');
    res.header(
      'Content-Disposition',
      'attachment; filename="relatorio_agendamentos_vetcare.xml"',
    );
    res.send(xml);
  };
}
