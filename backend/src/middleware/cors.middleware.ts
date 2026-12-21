import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.js';

export function corsMiddleware(req: Request, res: Response, next: NextFunction) {
  const requestOrigin = req.headers.origin?.replace(/\/+$/, '');
  const allowsAnyOrigin = env.allowedOrigins.includes('*');
  const isAllowedOrigin =
    Boolean(requestOrigin) && (allowsAnyOrigin || env.allowedOrigins.includes(requestOrigin!));

  res.header('Vary', 'Origin');
  res.header('X-Content-Type-Options', 'nosniff');
  res.header('X-Frame-Options', 'DENY');
  res.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (env.isProduction) {
    res.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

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
