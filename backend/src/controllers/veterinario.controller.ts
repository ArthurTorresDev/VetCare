import { Request, Response } from 'express';
import { VeterinarioRepository } from '../repositories/veterinario.repository.js';
import { AuditRepository } from '../repositories/audit.repository.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import {
  sendPlanRestrictionIfApplicable,
  subscriptionService,
} from '../services/subscription.service.js';

function validateVeterinario(data: Record<string, unknown>, partial = false): string | null {
  const has = (key: string) => Object.prototype.hasOwnProperty.call(data, key);
  if (!partial || has('nome')) {
    if (typeof data.nome !== 'string' || !data.nome.trim()) return 'Nome é obrigatório.';
    if (data.nome.trim().length > 150) return 'O nome deve ter no máximo 150 caracteres.';
  }
  if (!partial || has('crmv')) {
    if (typeof data.crmv !== 'string' || !data.crmv.trim()) return 'CRMV é obrigatório.';
    if (!/^CRMV-[A-Z]{2}-\d{1,5}$/i.test(data.crmv.trim())) {
      return 'Informe o CRMV no formato CRMV-UF-12345 (máximo de 13 caracteres).';
    }
  }
  if (!partial || has('email')) {
    if (typeof data.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
      return 'Informe um e-mail válido.';
    }
    if (data.email.trim().length > 150) return 'O e-mail deve ter no máximo 150 caracteres.';
  }
  if (
    has('telefone') &&
    data.telefone !== undefined &&
    data.telefone !== null &&
    String(data.telefone).trim()
  ) {
    const digits = String(data.telefone).replace(/\D/g, '');
    if (digits.length !== 10 && digits.length !== 11)
      return 'Informe um telefone válido com DDD (10 ou 11 dígitos).';
  }
  if (
    has('especialidade') &&
    data.especialidade !== undefined &&
    data.especialidade !== null &&
    String(data.especialidade).trim().length > 100
  ) {
    return 'A especialidade deve ter no máximo 100 caracteres.';
  }
  return null;
}

export class VeterinarioController {
  private repo: VeterinarioRepository;
  private audit: AuditRepository;

  constructor(repo = new VeterinarioRepository(), audit = new AuditRepository()) {
    this.repo = repo;
    this.audit = audit;
  }

  list = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      res.json(await this.repo.findAll(userId));
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao listar veterinários.' });
    }
  };

  getById = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const vet = await this.repo.findById(String(req.params.id), userId);
      if (!vet) return res.status(404).json({ error: 'Veterinário não encontrado.' });
      res.json(vet);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao buscar veterinário.' });
    }
  };

  create = async (req: Request, res: Response) => {
    try {
      const data = req.body ?? {};
      const validationError = validateVeterinario(data);
      if (validationError) return res.status(400).json({ error: validationError });

      const crmv = String(data.crmv).trim().toUpperCase();
      const email = String(data.email).trim().toLowerCase();
      const user = (req as AuthenticatedRequest).user;
      if (await this.repo.findByCrmv(crmv, user?.id))
        return res.status(409).json({ error: 'Já existe um veterinário com este CRMV.' });
      if (await this.repo.findByEmail(email, user?.id))
        return res.status(409).json({ error: 'Já existe um veterinário com este e-mail.' });

      await subscriptionService.requireQuota(user?.id, 'veterinarians');

      const created = await this.repo.create({
        nome: String(data.nome).trim(),
        crmv,
        especialidade:
          typeof data.especialidade === 'string' && data.especialidade.trim()
            ? data.especialidade.trim()
            : undefined,
        telefone: data.telefone ? String(data.telefone).trim() : undefined,
        email,
      }, user?.id);
      this.audit.log({
        userId: user?.id,
        action: 'CREATE',
        targetId: created.id,
        targetType: 'VETERINARIO',
        user: user?.email || 'Administração VetCare',
        details: `Veterinário cadastrado: ${created.nome} (CRMV: ${created.crmv})`,
      });
      res.status(201).json(created);
    } catch (err: any) {
      if (sendPlanRestrictionIfApplicable(res, err)) return;
      if (err.code === '23505')
        return res
          .status(409)
          .json({ error: 'CRMV ou e-mail já cadastrado para outro veterinário.' });
      res.status(500).json({ error: err.message || 'Erro ao criar veterinário.' });
    }
  };

  update = async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const data = req.body ?? {};
      const validationError = validateVeterinario(data, true);
      if (validationError) return res.status(400).json({ error: validationError });

      const user = (req as AuthenticatedRequest).user;
      const current = await this.repo.findById(id, user?.id);
      if (!current) return res.status(404).json({ error: 'Veterinário não encontrado.' });

      if (typeof data.crmv === 'string') {
        const existing = await this.repo.findByCrmv(data.crmv, user?.id);
        if (existing && existing.id !== id)
          return res.status(409).json({ error: 'Já existe um veterinário com este CRMV.' });
      }
      if (typeof data.email === 'string') {
        const existing = await this.repo.findByEmail(data.email, user?.id);
        if (existing && existing.id !== id)
          return res.status(409).json({ error: 'Já existe um veterinário com este e-mail.' });
      }

      const updated = await this.repo.update(id, {
        ...(typeof data.nome === 'string' ? { nome: data.nome.trim() } : {}),
        ...(typeof data.crmv === 'string' ? { crmv: data.crmv.trim().toUpperCase() } : {}),
        ...(typeof data.email === 'string' ? { email: data.email.trim().toLowerCase() } : {}),
        ...(Object.prototype.hasOwnProperty.call(data, 'especialidade')
          ? {
              especialidade:
                typeof data.especialidade === 'string' && data.especialidade.trim()
                  ? data.especialidade.trim()
                  : undefined,
            }
          : {}),
        ...(Object.prototype.hasOwnProperty.call(data, 'telefone')
          ? { telefone: data.telefone ? String(data.telefone).trim() : '' }
          : {}),
      }, user?.id);
      if (!updated) return res.status(404).json({ error: 'Veterinário não encontrado.' });

      this.audit.log({
        userId: user?.id,
        action: 'UPDATE',
        targetId: id,
        targetType: 'VETERINARIO',
        user: user?.email || 'Administração VetCare',
        details: `Cadastro do veterinário ${updated.nome} atualizado.`,
      });
      res.json(updated);
    } catch (err: any) {
      if (sendPlanRestrictionIfApplicable(res, err)) return;
      if (err.code === '23505')
        return res
          .status(409)
          .json({ error: 'CRMV ou e-mail já cadastrado para outro veterinário.' });
      res.status(500).json({ error: err.message || 'Erro ao atualizar veterinário.' });
    }
  };

  delete = async (req: Request, res: Response) => {
    try {
      const id = String(req.params.id);
      const user = (req as AuthenticatedRequest).user;
      const vet = await this.repo.findById(id, user?.id);
      if (!vet) return res.status(404).json({ error: 'Veterinário não encontrado.' });

      const success = await this.repo.delete(id, user?.id);
      if (!success) return res.status(404).json({ error: 'Veterinário não encontrado.' });

      this.audit.log({
        userId: user?.id,
        action: 'DELETE',
        targetId: id,
        targetType: 'VETERINARIO',
        user: user?.email || 'Administração VetCare',
        details: `Veterinário ${vet.nome} removido da equipe.`,
      });
      res.json({ message: 'Veterinário removido com sucesso.', id });
    } catch (err: any) {
      if (err.code === '23503')
        return res.status(409).json({
          error: 'Este veterinário possui atendimentos vinculados e não pode ser excluído.',
        });
      res.status(500).json({ error: err.message || 'Erro ao excluir veterinário.' });
    }
  };
}
