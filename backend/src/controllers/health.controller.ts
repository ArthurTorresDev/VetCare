import { Request, Response } from 'express';
import { db } from '../database/db.js';

export class HealthController {
  async check(_req: Request, res: Response) {
    let database: 'connected' | 'in-memory' | 'error' = db.isAvailable() ? 'connected' : 'in-memory';

    if (db.isAvailable()) {
      try {
        await db.query('SELECT 1');
      } catch {
        database = 'error';
      }
    }

    res.status(database === 'error' ? 503 : 200).json({
      status: database === 'error' ? 'degraded' : 'ok',
      service: 'VetCare API',
      database,
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    });
  }
}
