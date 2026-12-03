import type { NextFunction, Request, Response } from 'express';

/**
 * Utilitários gerais do backend
 */
export function formatErrorResponse(message: string, details?: unknown) {
  return {
    error: message,
    ...(details ? { details } : {}),
  };
}

export function isValidIsoDate(dateString: string): boolean {
  const date = new Date(dateString);
  return !isNaN(date.getTime());
}

/**
 * Wrapper para handlers Express assíncronos que encaminha rejeições
 * diretamente ao `errorHandler` centralizado.
 */
export function asyncHandler<TReq extends Request = Request>(
  fn: (req: TReq, res: Response, next: NextFunction) => Promise<unknown> | unknown,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req as TReq, res, next)).catch(next);
  };
}
