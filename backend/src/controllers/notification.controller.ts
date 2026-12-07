import { NextFunction, Request, Response } from 'express';
import { NotificationRepository } from '../repositories/notification.repository.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';

export class NotificationController {
  private repo: NotificationRepository;

  constructor(repo = new NotificationRepository()) {
    this.repo = repo;
  }

  list = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as AuthenticatedRequest).user?.id;
      const notifications = await this.repo.findAll(200, userId);
      res.json(notifications);
    } catch (err) {
      next(err);
    }
  };
}
