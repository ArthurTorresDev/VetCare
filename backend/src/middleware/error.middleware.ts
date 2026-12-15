import { Request, Response, NextFunction } from 'express';
import { AuthenticationError } from '../services/auth.service.js';
import { PlanRestrictionError } from '../services/subscription.service.js';
import { env } from '../config/env.js';

export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof AuthenticationError) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code || undefined,
      details: err.details || undefined,
    });
  }

  if (err instanceof PlanRestrictionError) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      plan: err.plan,
      requiredPlan: err.requiredPlan,
      resource: err.resource,
      limit: err.limit,
      current: err.current,
    });
  }

  if (!env.isTest) {
    console.error('[Unhandled Error]', err);
  }

  const status = typeof err.statusCode === 'number' ? err.statusCode : err.status || 500;
  const message =
    status === 500 && env.isProduction
      ? 'Ocorreu um erro interno no servidor.'
      : err.message || 'Erro interno do servidor';

  res.status(status).json({
    error: message,
    details: err.details || undefined,
  });
}
