import { Request, Response } from 'express';
import { PetRepository } from '../repositories/pet.repository.js';
import { ClientRepository } from '../repositories/client.repository.js';
import { AuditRepository } from '../repositories/audit.repository.js';
import { storageService, StorageService } from '../services/storage.service.js';
import { hasValidImageMagicBytes } from '../middleware/upload.middleware.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import {
  sendPlanRestrictionIfApplicable,
  subscriptionService,
} from '../services/subscription.service.js';

export class PetController {
  private petRepo: PetRepository;
  private clientRepo: ClientRepository;
  private auditRepo: AuditRepository;
  private storage: StorageService;

  constructor(
    petRepo = new PetRepository(),
    clientRepo = new ClientRepository(),
    auditRepo = new AuditRepository(),
    storage = storageService,
  ) {
    this.petRepo = petRepo;
    this.clientRepo = clientRepo;
    this.auditRepo = auditRepo;
    this.storage = storage;
  }

  list = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const { clientId, species } = req.query;
      let pets = await this.petRepo.findAll(userId);
      if (clientId && typeof clientId === 'string') {
        pets = pets.filter((p) => p.clientId === clientId);
      }
      if (species && typeof species === 'string') {
        pets = pets.filter((p) => p.species.toLowerCase() === species.toLowerCase());
      }
      res.json(pets);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Erro ao listar animais.' });
    }
  };

  getById = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const id = String(req.params.id);
      const pet = await this.petRepo.findById(id, userId);
      if (!pet) {
        return res.status(404).json({ error: 'Animal paciente não encontrado.' });
      }
      res.json(pet);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Erro ao buscar animal.' });
    }
  };

  create = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const {
        clientId,
        name,
        species,
        breed,
        sex,
        birthDate,
        weightKg,
        fotoUrl,
        alergiasMedicamentos,
        notes,
      } = req.body;

      if (!clientId || !name || !species) {
        return res.status(400).json({ error: 'clientId, name e species são obrigatórios.' });
      }

      const client = await this.clientRepo.findById(clientId, userId);
      if (!client) {
        return res.status(404).json({ error: 'Cliente tutor não encontrado.' });
      }

      await subscriptionService.requireQuota(userId, 'petsPerTutor', { tutorId: clientId });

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
        details: `Novo pet cadastrado: ${created.name} (${created.species}) para ${client.name}`,
      });

      res.status(201).json(created);
    } catch (err: any) {
      if (sendPlanRestrictionIfApplicable(res, err)) return;
      res.status(500).json({ error: err?.message || 'Erro ao cadastrar animal.' });
    }
  };

  update = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const id = String(req.params.id);
      const existing = await this.petRepo.findById(id, userId);
      if (!existing) {
        return res.status(404).json({ error: 'Animal paciente não encontrado.' });
      }

      const updated = await this.petRepo.update(id, req.body, userId);
      if (!updated) {
        return res.status(404).json({ error: 'Animal paciente não encontrado.' });
      }

      this.auditRepo.log({
        action: 'UPDATE_STATUS',
        targetId: id,
        targetType: 'PET',
        user: (req as AuthenticatedRequest).user?.email || 'Recepção (VetCare)',
        details: `Dados do pet ${updated.name} atualizados.`,
      });

      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Erro ao atualizar dados do animal.' });
    }
  };

  uploadFoto = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const id = String(req.params.id);
      const pet = await this.petRepo.findById(id, userId);
      if (!pet) {
        return res.status(404).json({ error: 'Animal paciente não encontrado.' });
      }

      if (!req.file) {
        return res.status(400).json({ error: 'Nenhum arquivo de imagem foi enviado.' });
      }

      if (!hasValidImageMagicBytes(req.file.buffer)) {
        return res.status(400).json({
          error: 'Conteúdo de arquivo inválido. Envie uma imagem real (JPEG, PNG, WebP ou GIF).',
        });
      }

      // 1. Remove foto anterior para evitar arquivos órfãos no bucket
      if (pet.fotoUrl) {
        await this.storage.deletePetFoto(pet.fotoUrl);
      }

      // 2. Faz o upload da nova imagem para o bucket `pet-fotos`
      const fotoUrl = await this.storage.uploadPetFoto(
        id,
        req.file.buffer,
        req.file.mimetype,
        req.file.originalname,
      );

      // 3. Atualiza o registro do pet com a URL da foto
      const updated = await this.petRepo.update(id, { fotoUrl }, userId);

      this.auditRepo.log({
        action: 'UPDATE_STATUS',
        targetId: id,
        targetType: 'PET',
        user: (req as AuthenticatedRequest).user?.email || 'Recepção (VetCare)',
        details: `Foto atualizada para o pet ${pet.name}.`,
      });

      res.json({ message: 'Foto do pet atualizada com sucesso.', fotoUrl, pet: updated });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao processar foto do pet.' });
    }
  };

  delete = async (req: Request, res: Response) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const id = String(req.params.id);
      const pet = await this.petRepo.findById(id, userId);
      if (!pet) {
        return res.status(404).json({ error: 'Animal paciente não encontrado.' });
      }

      // Remove foto do Storage para não deixar arquivo órfão
      if (pet.fotoUrl) {
        await this.storage.deletePetFoto(pet.fotoUrl);
      }

      await this.petRepo.delete(id, userId);
      this.auditRepo.log({
        action: 'CANCEL',
        targetId: id,
        targetType: 'PET',
        user: (req as AuthenticatedRequest).user?.email || 'Recepção (VetCare)',
        details: `Pet ${pet.name} excluído do sistema.`,
      });

      res.json({ message: 'Animal removido com sucesso.', id });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Erro ao excluir animal.' });
    }
  };
}
