import type { NextFunction, Request, Response } from 'express';
import { publicClinicService } from '../services/public-clinic.service.js';

export class PublicClinicController {
  public list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const stateCode = typeof req.query.state === 'string' ? req.query.state : undefined;
      const citySlug = typeof req.query.city === 'string' ? req.query.city : undefined;
      const clinics = await publicClinicService.list({ stateCode, citySlug });
      res.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600');
      res.json({ clinics });
    } catch (error) {
      next(error);
    }
  };

  public getByRoute = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const clinic = await publicClinicService.findByRoute(
        String(req.params.state), String(req.params.city), String(req.params.slug),
      );
      if (!clinic) {
        res.status(404).json({ error: 'Clínica pública não encontrada.' });
        return;
      }
      res.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600');
      res.json(clinic);
    } catch (error) {
      next(error);
    }
  };

  public sitemap = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.set('Cache-Control', 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400');
      res.json({ clinics: await publicClinicService.list({ limit: 1000 }) });
    } catch (error) {
      next(error);
    }
  };
}

export const publicClinicController = new PublicClinicController();
