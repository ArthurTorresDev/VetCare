import { Request, Response } from 'express';
import { ServiceCategory } from '@vetcare/shared';
import { ServiceRepository } from '../repositories/service.repository.js';
import { AuditRepository } from '../repositories/audit.repository.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { subscriptionService } from '../services/subscription.service.js';
import { asyncHandler } from '../utils/index.js';

export class ServiceController {
  private serviceRepo: ServiceRepository;
  private auditRepo: AuditRepository;

  constructor(serviceRepo = new ServiceRepository(), auditRepo = new AuditRepository()) {
    this.serviceRepo = serviceRepo;
    this.auditRepo = auditRepo;
  }

  list = asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).user?.id;
    const onlyActive = req.query.active === 'true';
    const list = await this.serviceRepo.findAll(onlyActive, userId);
    res.json(list);
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).user?.id;
    const id = String(req.params.id);
    const service = await this.serviceRepo.findById(id, userId);
    if (!service) {
      return res.status(404).json({ error: 'Serviço não encontrado.' });
    }
    res.json(service);
  });

  create = asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).user?.id;
    await subscriptionService.requireFeature(
      userId,
      'CREATE_CUSTOM_SERVICES',
      'A criação de serviços personalizados está disponível a partir do plano Básico. No plano Free você pode editar os serviços padrão.',
    );
    const nome = req.body.nome || req.body.name;
    const categoria = req.body.categoria || req.body.category;
    const duracaoRaw =
      req.body.duracao_minutos !== undefined
        ? req.body.duracao_minutos
        : req.body.durationMinutes !== undefined
          ? req.body.durationMinutes
          : req.body.duracaoMinutos;

    if (!nome || typeof nome !== 'string' || !nome.trim()) {
      return res.status(400).json({ error: 'O campo nome (string) é obrigatório.' });
    }

    if (!categoria || typeof categoria !== 'string' || !categoria.trim()) {
      return res.status(400).json({ error: 'O campo categoria (string) é obrigatório.' });
    }

    const duracaoMinutos =
      duracaoRaw === undefined || duracaoRaw === null || duracaoRaw === ''
        ? 0
        : Number(duracaoRaw);
    if (!Number.isInteger(duracaoMinutos) || duracaoMinutos < 0) {
      return res.status(400).json({
        error: 'O campo duracao_minutos deve ser um número inteiro maior ou igual a zero.',
      });
    }

    const created = await this.serviceRepo.create(
      {
        name: nome.trim(),
        category: categoria.trim() as ServiceCategory,
        durationMinutes: duracaoMinutos,
        price: req.body.price ? Number(req.body.price) : 0,
        colorHex: req.body.colorHex || '#0284c7',
        description: req.body.description,
        isActive: req.body.isActive !== false,
        requiredProfessional: req.body.requiredProfessional,
        requiredResource: req.body.requiredResource,
        resourceBufferMinutes: req.body.resourceBufferMinutes === undefined ? 15 : Number(req.body.resourceBufferMinutes),
        instructions: req.body.instructions,
      },
      userId,
    );

    this.auditRepo.log({
      userId,
      action: 'CREATE',
      targetId: created.id,
      targetType: 'SERVICE',
      user: (req as AuthenticatedRequest).user?.email || 'Administração VetCare',
      details: `Novo serviço cadastrado: ${created.name} (${created.durationMinutes} min)`,
    });

    res.status(201).json(created);
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).user?.id;
    const id = String(req.params.id);
    const existing = await this.serviceRepo.findById(id, userId);
    if (!existing) {
      return res.status(404).json({ error: 'Serviço não encontrado.' });
    }

    const updates: any = { ...req.body };
    if (req.body.resourceBufferMinutes !== undefined) {
      const buffer = Number(req.body.resourceBufferMinutes);
      if (!Number.isInteger(buffer) || buffer < 0 || buffer > 240) {
        return res.status(400).json({ error: 'resourceBufferMinutes deve ser um inteiro entre 0 e 240.' });
      }
      updates.resourceBufferMinutes = buffer;
    }
    if (req.body.nome !== undefined) updates.name = req.body.nome;
    if (req.body.categoria !== undefined) updates.category = req.body.categoria;
    const durationInput = req.body.duracao_minutos !== undefined ? req.body.duracao_minutos : req.body.durationMinutes;
    if (durationInput !== undefined) {
      const d = durationInput === null || durationInput === '' ? 0 : Number(durationInput);
      if (!Number.isInteger(d) || d < 0) {
        return res.status(400).json({
          error: 'O campo duracao_minutos deve ser um número inteiro maior ou igual a zero.',
        });
      }
      updates.durationMinutes = d;
    }

    const updated = await this.serviceRepo.update(id, updates, userId);
    if (!updated) {
      return res.status(404).json({ error: 'Serviço não encontrado.' });
    }

    this.auditRepo.log({
      userId,
      action: 'UPDATE',
      targetId: id,
      targetType: 'SERVICE',
      user: (req as AuthenticatedRequest).user?.email || 'Administração VetCare',
      details: `Serviço clínico atualizado: ${updated.name}`,
    });

    res.json(updated);
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as AuthenticatedRequest).user?.id;
    await subscriptionService.requireFeature(
      userId,
      'CREATE_CUSTOM_SERVICES',
      'A exclusão de serviços está disponível a partir do plano Básico. No plano Free você pode editar os serviços padrão.',
    );
    const id = String(req.params.id);
    const service = await this.serviceRepo.findById(id, userId);
    if (!service) {
      return res.status(404).json({ error: 'Serviço não encontrado.' });
    }

    await this.serviceRepo.delete(id, userId);
    this.auditRepo.log({
      userId,
      action: 'DELETE',
      targetId: id,
      targetType: 'SERVICE',
      user: (req as AuthenticatedRequest).user?.email || 'Administração VetCare',
      details: `Serviço ${service.name} removido do catálogo.`,
    });

    res.json({ message: 'Serviço removido com sucesso.', id });
  });
}
