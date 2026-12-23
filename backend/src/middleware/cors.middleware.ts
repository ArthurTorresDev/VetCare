import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.js';

/**
 * Middleware responsável exclusivamente pela política de CORS.
 * Cabeçalhos de segurança HTTP são gerenciados em security-headers.middleware.ts.
 */
export function corsMiddleware(req: Request, res: Response, next: NextFunction) {
  const requestOrigin = req.headers.origin?.replace(/\/+$/, '');
  const allowsAnyOrigin = env.allowedOrigins.includes('*');
  const isAllowedOrigin =
    Boolean(requestOrigin) && (allowsAnyOrigin || env.allowedOrigins.includes(requestOrigin!));

  res.append('Vary', 'Origin');

  if (requestOrigin && isAllowedOrigin) {
    res.header('Access-Control-Allow-Origin', allowsAnyOrigin ? '*' : requestOrigin);
    res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }

  if (req.method === 'OPTIONS') {
    if (requestOrigin && !isAllowedOrigin) {
      res.sendStatus(403);
      return;
    }
    res.sendStatus(204);
    return;
  }

  next();
}
