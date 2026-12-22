import { Request, Response } from 'express';
import type { ClinicResourceStatus, ClinicResourceType } from '@vetcare/shared';
import { ClinicResourceRepository } from '../repositories/clinic-resource.repository.js';
import { AuditRepository } from '../repositories/audit.repository.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';

const VALID_TYPES: readonly ClinicResourceType[] = ['SALA', 'EQUIPAMENTO', 'ESTRUTURA'];
const VALID_STATUSES: readonly ClinicResourceStatus[] = [
  'DISPONIVEL',
  'INDISPONIVEL',
  'EM_MANUTENCAO',
];

function validatePayload(data: Record<string, unknown>, partial = false): string | null {
  const has = (key: string) => Object.prototype.hasOwnProperty.call(data, key);

  if (!partial || has('name')) {
    if (typeof data.name !== 'string' || !data.name.trim()) return 'Nome é obrigatório.';
    if (data.name.trim().length > 150) return 'O nome deve ter no máximo 150 caracteres.';
  }
  if (!partial || has('type')) {
    if (data.type !== undefined && !VALID_TYPES.includes(data.type as ClinicResourceType)) {
      return 'Tipo inválido.';
    }
  }
  if (!partial || has('status')) {
    if (!VALID_STATUSES.includes(data.status as ClinicResourceStatus)) {
      return 'Status inválido. Escolha Disponível, Indisponível ou Em manutenção.';
    }
  }
  if (has('capacity') && data.capacity !== undefined && data.capacity !== null && data.capacity !== '') {
    const cap = Number(data.capacity);
    if (!Number.isInteger(cap) || cap < 0) {
      return 'A capacidade deve ser um número inteiro maior ou igual a 0.';
    }
  }
  if (has('availableQuantity') && data.availableQuantity !== undefined && data.availableQuantity !== null) {
    const qty = Number(data.availableQuantity);
    if (!Number.isInteger(qty) || qty < 0) {
      return 'A quantidade disponível deve ser um número inteiro maior ou igual a 0.';
    }
  }
  return null;
}

export class ClinicResourceController {
  private repo: ClinicResourceRepository;
  private audit: AuditRepository;

  constructor(repo = new ClinicResourceRepository(), audit = new AuditRepository()) {
    this.repo = repo;
    this.audit = audit;
  }

  list = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      res.json(await this.repo.findAll(userId));
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao listar recursos e salas.' });
    }
  };

  getById = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const item = await this.repo.findById(String(req.params.id), userId);
      if (!item) return res.status(404).json({ error: 'Recurso ou sala não encontrado.' });
      res.json(item);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao buscar recurso ou sala.' });
    }
  };

  create = async (req: Request, res: Response) => {
    try {
      const data = req.body ?? {};
      const validationError = validatePayload(data);
      if (validationError) return res.status(400).json({ error: validationError });

      const user = (req as AuthenticatedRequest).user;
      const created = await this.repo.create(
        {
          name: String(data.name).trim(),
          type: (data.type as ClinicResourceType) || 'SALA',
          officeName: typeof data.officeName === 'string' ? data.officeName.trim() : undefined,
          description: typeof data.description === 'string' ? data.description.trim() : undefined,
          capacity:
            data.capacity !== undefined && data.capacity !== null && data.capacity !== ''
              ? Number(data.capacity)
              : undefined,
          availableQuantity:
            data.availableQuantity !== undefined && data.availableQuantity !== null
              ? Number(data.availableQuantity)
              : 1,
          status: data.status as ClinicResourceStatus,
          notes: typeof data.notes === 'string' ? data.notes.trim() : undefined,
        },
        user?.id,
      );

      this.audit.log({
        userId: user?.id,
        action: 'CREATE',
        targetId: created.id,
        targetType: 'CLINIC_RESOURCE' as any,
        user: user?.email || 'Administração VetCare',
        details: `Recurso/sala cadastrado: ${created.name} (${created.type})`,
      });
      res.status(201).json(created);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao cadastrar recurso ou sala.' });
    }
  };

  update = async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const data = req.body ?? {};
      const validationError = validatePayload(data, true);
      if (validationError) return res.status(400).json({ error: validationError });

      const user = (req as AuthenticatedRequest).user;
      const existing = await this.repo.findById(id, user?.id);
      if (!existing) return res.status(404).json({ error: 'Recurso ou sala não encontrado.' });

      const updated = await this.repo.update(
        id,
        {
          ...(typeof data.name === 'string' ? { name: data.name.trim() } : {}),
          ...(data.type ? { type: data.type as ClinicResourceType } : {}),
          ...(Object.prototype.hasOwnProperty.call(data, 'officeName')
            ? { officeName: typeof data.officeName === 'string' ? data.officeName.trim() : undefined }
            : {}),
          ...(Object.prototype.hasOwnProperty.call(data, 'description')
            ? { description: typeof data.description === 'string' ? data.description.trim() : undefined }
            : {}),
          ...(Object.prototype.hasOwnProperty.call(data, 'capacity')
            ? {
                capacity:
                  data.capacity !== undefined && data.capacity !== null && data.capacity !== ''
                    ? Number(data.capacity)
                    : undefined,
              }
            : {}),
          ...(Object.prototype.hasOwnProperty.call(data, 'availableQuantity')
            ? { availableQuantity: Number(data.availableQuantity) }
            : {}),
          ...(data.status ? { status: data.status as ClinicResourceStatus } : {}),
          ...(Object.prototype.hasOwnProperty.call(data, 'notes')
            ? { notes: typeof data.notes === 'string' ? data.notes.trim() : undefined }
            : {}),
        },
        user?.id,
      );
      if (!updated) return res.status(404).json({ error: 'Recurso ou sala não encontrado.' });

      this.audit.log({
        userId: user?.id,
        action: 'UPDATE',
        targetId: id,
        targetType: 'CLINIC_RESOURCE' as any,
        user: user?.email || 'Administração VetCare',
        details: `Recurso/sala atualizado: ${updated.name}`,
      });
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao atualizar recurso ou sala.' });
    }
  };

  delete = async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const user = (req as AuthenticatedRequest).user;
      const item = await this.repo.findById(id, user?.id);
      if (!item) return res.status(404).json({ error: 'Recurso ou sala não encontrado.' });

      const deleted = await this.repo.delete(id, user?.id);
      if (!deleted) return res.status(404).json({ error: 'Recurso ou sala não encontrado.' });

      this.audit.log({
        userId: user?.id,
        action: 'DELETE',
        targetId: id,
        targetType: 'CLINIC_RESOURCE' as any,
        user: user?.email || 'Administração VetCare',
        details: `Recurso/sala removido: ${item.name}`,
      });
      res.json({ message: 'Recurso ou sala removido com sucesso.', id });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao excluir recurso ou sala.' });
    }
  };
}
