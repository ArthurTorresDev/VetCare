import { NextFunction, Request, Response } from 'express';
import { AuditRepository } from '../repositories/audit.repository.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';

export class AuditController {
  private auditRepo: AuditRepository;

  constructor(auditRepo = new AuditRepository()) {
    this.auditRepo = auditRepo;
  }

  list = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = (req as AuthenticatedRequest).user;
      const logs = await this.auditRepo.findAll({ user });
      res.json(logs);
    } catch (err) {
      next(err);
    }
  };
}
