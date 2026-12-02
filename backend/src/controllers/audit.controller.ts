import { NextFunction, Request, Response } from 'express';
import { AuditRepository } from '../repositories/audit.repository.js';

export class AuditController {
  private auditRepo: AuditRepository;

  constructor(auditRepo = new AuditRepository()) {
    this.auditRepo = auditRepo;
  }

  list = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const logs = await this.auditRepo.findAll();
      res.json(logs);
    } catch (err) {
      next(err);
    }
  };
}
