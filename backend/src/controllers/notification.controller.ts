import { NextFunction, Request, Response } from 'express';
import { NotificationRepository } from '../repositories/notification.repository.js';

export class NotificationController {
  private repo: NotificationRepository;

  constructor(repo = new NotificationRepository()) {
    this.repo = repo;
  }

  list = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const notifications = await this.repo.findAll();
      res.json(notifications);
    } catch (err) {
      next(err);
    }
  };
}
