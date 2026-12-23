import type { Request, Response, NextFunction } from 'express';
import { LeadValidationError, leadService } from '../services/lead.service.js';

export class LeadController {
  public createDemoRequest = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const result = await leadService.submitDemoRequest(req.body ?? {}, {
        ip: req.ip || req.socket.remoteAddress,
        userAgent: req.headers['user-agent'],
      });

      res.status(201).json({
        message: 'Solicitação de demonstração recebida com sucesso.',
        ...result,
      });
    } catch (error) {
      if (error instanceof LeadValidationError) {
        res.status(error.statusCode).json({
          error: error.message,
          code: error.code,
          details: error.details,
        });
        return;
      }
      next(error);
    }
  };
}

export const leadController = new LeadController();
