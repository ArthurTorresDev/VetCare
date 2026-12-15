import { Request, Response } from 'express';
import { ClientRepository } from '../repositories/client.repository.js';
import { PetRepository } from '../repositories/pet.repository.js';
import { AuditRepository } from '../repositories/audit.repository.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import {
  sendPlanRestrictionIfApplicable,
  subscriptionService,
} from '../services/subscription.service.js';

export class ClientController {
  private clientRepo: ClientRepository;
  private petRepo: PetRepository;
  private auditRepo: AuditRepository;

  constructor(
    clientRepo = new ClientRepository(),
    petRepo = new PetRepository(),
    auditRepo = new AuditRepository(),
  ) {
    this.clientRepo = clientRepo;
    this.petRepo = petRepo;
    this.auditRepo = auditRepo;
  }

  list = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const { search } = req.query;
      const [clientes, pets] = await Promise.all([
        search
          ? this.clientRepo.search(String(search), userId)
          : this.clientRepo.findAll(userId),
        this.petRepo.findAll(userId),
      ]);
      const petsByClient = new Map<string, typeof pets>();
      for (const p of pets) {
        const list = petsByClient.get(p.clientId);
        if (list) list.push(p);
        else petsByClient.set(p.clientId, [p]);
      }
      const clientesWithPets = clientes.map((c) => ({
        ...c,
        pets: petsByClient.get(c.id) || [],
      }));

      res.json(clientesWithPets);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Erro ao listar tutores.' });
    }
  };

  getById = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const id = String(req.params.id);
      const client = await this.clientRepo.findById(id, userId);
      if (!client) {
        return res.status(404).json({ error: 'Cliente tutor não encontrado.' });
      }
      const pets = await this.petRepo.findByClientId(id, userId);
      res.json({ ...client, pets });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Erro ao buscar tutor.' });
    }
  };

  create = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const { name, phone, email, cpf, whatsapp, endereco } = req.body;
      if (!name || !phone) {
        return res.status(400).json({ error: 'Nome e telefone são obrigatórios.' });
      }

      const phoneDigits = String(phone).replace(/\D/g, '');
      if (phoneDigits.length !== 10 && phoneDigits.length !== 11) {
        return res.status(400).json({
          error: 'Informe um telefone válido com DDD (10 ou 11 dígitos).',
        });
      }

      if (cpf && String(cpf).trim()) {
        const cpfDigits = String(cpf).replace(/\D/g, '');
        if (cpfDigits.length !== 11) {
          return res.status(400).json({
            error: 'O CPF deve conter exatamente 11 dígitos.',
          });
        }
      }

      await subscriptionService.requireQuota(userId, 'tutors');

      const created = await this.clientRepo.create(
        { name, phone, email: email || '', cpf, whatsapp, endereco },
        userId,
      );

      this.auditRepo.log({
        action: 'CREATE',
        targetId: created.id,
        targetType: 'CLIENT',
        user: (req as AuthenticatedRequest).user?.email || 'Recepção (VetCare)',
        details: `Novo tutor cadastrado: ${created.name} (${created.phone})`,
      });

      res.status(201).json(created);
    } catch (err: any) {
      if (sendPlanRestrictionIfApplicable(res, err)) return;
      res.status(500).json({ error: err?.message || 'Erro ao cadastrar tutor.' });
    }
  };

  update = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const id = String(req.params.id);

      if (req.body.phone !== undefined) {
        const phoneDigits = String(req.body.phone).replace(/\D/g, '');
        if (phoneDigits.length !== 10 && phoneDigits.length !== 11) {
          return res.status(400).json({
            error: 'Informe um telefone válido com DDD (10 ou 11 dígitos).',
          });
        }
      }

      if (req.body.cpf !== undefined && String(req.body.cpf).trim()) {
        const cpfDigits = String(req.body.cpf).replace(/\D/g, '');
        if (cpfDigits.length !== 11) {
          return res.status(400).json({
            error: 'O CPF deve conter exatamente 11 dígitos.',
          });
        }
      }

      const updated = await this.clientRepo.update(id, req.body, userId);
      if (!updated) {
        return res.status(404).json({ error: 'Cliente tutor não encontrado.' });
      }

      this.auditRepo.log({
        action: 'UPDATE_STATUS',
        targetId: id,
        targetType: 'CLIENT',
        user: (req as AuthenticatedRequest).user?.email || 'Recepção (VetCare)',
        details: `Dados do tutor ${updated.name} atualizados.`,
      });

      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Erro ao atualizar tutor.' });
    }
  };

  delete = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const id = String(req.params.id);
      const client = await this.clientRepo.findById(id, userId);
      if (!client) {
        return res.status(404).json({ error: 'Cliente tutor não encontrado.' });
      }

      await this.clientRepo.delete(id, userId);
      this.auditRepo.log({
        action: 'CANCEL',
        targetId: id,
        targetType: 'CLIENT',
        user: (req as AuthenticatedRequest).user?.email || 'Recepção (VetCare)',
        details: `Tutor ${client.name} excluído do sistema.`,
      });

      res.json({ message: 'Tutor removido com sucesso.', id });
    } catch (err: any) {
      console.error('[ClientController] Erro ao excluir tutor:', err);
      res.status(500).json({ error: err?.message || 'Erro ao excluir tutor.' });
    }
  };

  getPets = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const clientId = String(req.params.id);
      const pets = await this.petRepo.findByClientId(clientId, userId);
      res.json(pets);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Erro ao buscar animais do tutor.' });
    }
  };

  addPet = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const clientId = String(req.params.id);
      const client = await this.clientRepo.findById(clientId, userId);
      if (!client) {
        return res.status(404).json({ error: 'Cliente tutor não encontrado.' });
      }

      const { name, species, breed, sex, birthDate, weightKg, notes, fotoUrl, alergiasMedicamentos } = req.body;
      if (!name || !species) {
        return res.status(400).json({ error: 'Nome e espécie são obrigatórios.' });
      }

      const created = await this.petRepo.create(
        {
          clientId,
          name,
          species,
          breed: breed || 'SRD (Sem Raça Definida)',
          sex,
          birthDate,
          weightKg: weightKg ? Number(weightKg) : undefined,
          fotoUrl,
          alergiasMedicamentos,
          notes,
        },
        userId,
      );

      this.auditRepo.log({
        action: 'CREATE',
        targetId: created.id,
        targetType: 'PET',
        user: (req as AuthenticatedRequest).user?.email || 'Recepção (VetCare)',
        details: `Novo animal cadastrado: ${created.name} (${created.species} - ${created.breed}) para o tutor ${client.name}`,
      });

      res.status(201).json(created);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Erro ao cadastrar animal.' });
    }
  };
}
