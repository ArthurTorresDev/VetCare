import type { NextFunction, Response } from 'express';
import type { ClinicPlan } from '@vetcare/shared';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { subscriptionService } from '../services/subscription.service.js';

export class SubscriptionController {
  public getCurrent = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Autenticação necessária.' });
        return;
      }
      const snapshot = await subscriptionService.getSnapshot(req.user.id);
      res.json(snapshot);
    } catch (error) {
      next(error);
    }
  };

  public changePlan = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Autenticação necessária.' });
        return;
      }
      const plan = String(req.body?.plan || '').trim().toUpperCase() as ClinicPlan;
      const snapshot = await subscriptionService.changePlan(req.user.id, plan);
      res.json(snapshot);
    } catch (error) {
      next(error);
    }
  };

  public updateReminders = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Autenticação necessária.' });
        return;
      }
      const settings = await subscriptionService.updateReminderSettings(req.user.id, req.body || {});
      res.json(settings);
    } catch (error) {
      next(error);
    }
  };

  public toggleEarlyAccess = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Autenticação necessária.' });
        return;
      }
      const flag = String(req.body?.flag || '').trim();
      const enabled = Boolean(req.body?.enabled);
      if (!flag) {
        res.status(400).json({ error: 'Informe a flag experimental.' });
        return;
      }
      const flags = await subscriptionService.toggleEarlyAccessFlag(req.user.id, flag, enabled);
      res.json({ earlyAccessFlags: flags });
    } catch (error) {
      next(error);
    }
  };

  public listFeedback = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Autenticação necessária.' });
        return;
      }
      const items = await subscriptionService.listFeedback(req.user.id);
      res.json(items);
    } catch (error) {
      next(error);
    }
  };

  public submitFeedback = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Autenticação necessária.' });
        return;
      }
      const item = await subscriptionService.submitFeedback(req.user.id, req.body || {});
      res.status(201).json(item);
    } catch (error) {
      next(error);
    }
  };
}

export const subscriptionController = new SubscriptionController();
