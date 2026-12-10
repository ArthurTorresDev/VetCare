import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { clinicService } from '../services/clinic.service.js';

export class ClinicController {
  public listMine = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Autenticação necessária.' });
        return;
      }
      res.json({ clinics: await clinicService.listForUser(req.user.id) });
    } catch (error) {
      next(error);
    }
  };

  public create = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Autenticação necessária.' });
        return;
      }
      res.status(201).json(await clinicService.createForOwner(req.user.id, req.body));
    } catch (error) {
      next(error);
    }
  };

  public updatePublicProfile = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Autenticação necessária.' });
        return;
      }
      res.json(await clinicService.updatePublicProfile(req.user.id, String(req.params.id), req.body || {}));
    } catch (error) {
      next(error);
    }
  };
}

export const clinicController = new ClinicController();
