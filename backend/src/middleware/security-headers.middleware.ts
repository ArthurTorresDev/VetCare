import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env.js';

/**
 * Middleware dedicado de headers HTTP de segurança (defesa em profundidade).
 * Separa responsabilidades de segurança dos cabeçalhos CORS.
 */
export function securityHeadersMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

  // CSP restritiva para respostas JSON da API; preserva Swagger UI em /api/docs
  if (!req.path.startsWith('/api/docs') && !req.path.startsWith('/docs')) {
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  }

  if (env.isProduction) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  next();
}
