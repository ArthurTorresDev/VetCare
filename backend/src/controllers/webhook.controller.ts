import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { webhookService } from '../services/webhook.service.js';

export class WebhookController {
  public list = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) { res.status(401).json({ error: 'Autenticação necessária.' }); return; }
      res.json({ webhooks: await webhookService.list(req.user.id) });
    } catch (error) { next(error); }
  };

  public create = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) { res.status(401).json({ error: 'Autenticação necessária.' }); return; }
      const { url, eventTypes } = req.body || {};
      if (typeof url !== 'string' || !Array.isArray(eventTypes) || eventTypes.some((event: unknown) => typeof event !== 'string')) {
        res.status(400).json({ error: 'Informe uma URL e uma lista de eventos.' });
        return;
      }
      res.status(201).json(await webhookService.create(req.user.id, url, eventTypes));
    } catch (error) { next(error); }
  };

  public delete = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) { res.status(401).json({ error: 'Autenticação necessária.' }); return; }
      const deleted = await webhookService.delete(req.user.id, String(req.params.id));
      if (!deleted) { res.status(404).json({ error: 'Webhook não encontrado.' }); return; }
      res.status(204).end();
    } catch (error) { next(error); }
  };
}

export const webhookController = new WebhookController();
