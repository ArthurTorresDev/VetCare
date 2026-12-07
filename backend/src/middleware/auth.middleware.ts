import { Request, Response, NextFunction } from 'express';
import { tokenService } from '../services/token.service.js';
import { PostgresUserRepository } from '../repositories/postgres-user.repository.js';
import type { UserRole } from '@vetcare/shared';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name?: string;
  role: UserRole;
  jti: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
  token?: string;
}

/** Restringe operações internas a papéis explicitamente autorizados. */
export function authorizeRoles(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Autenticação necessária.', code: 'AUTH_REQUIRED' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Você não tem permissão para esta operação.', code: 'FORBIDDEN' });
      return;
    }
    next();
  };
}

/**
 * Middleware para validação de Bearer Token JWT e controle de acesso a rotas protegidas.
 *
 * Além de verificar a assinatura e validade do token JWT, consulta o banco de dados
 * para garantir que o usuário ainda existe e está ativo — invalidando automaticamente
 * sessões de usuários removidos ou desativados.
 */
export async function authenticateToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      res.status(401).json({
        error: 'Acesso não autorizado. Cabeçalho de autorização não fornecido.',
        code: 'AUTH_HEADER_MISSING',
      });
      return;
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      res.status(401).json({
        error: 'Formato de autorização inválido. Utilize o padrão: Bearer <token>.',
        code: 'AUTH_HEADER_MALFORMED',
      });
      return;
    }

    const token = parts[1];
    const verification = tokenService.verifyToken(token);

    if (!verification.isValid || !verification.payload) {
      if (verification.isRevoked) {
        res.status(401).json({
          error: 'Sessão encerrada ou token revogado. Faça login novamente.',
          code: 'TOKEN_REVOKED',
        });
        return;
      }

      if (verification.isExpired) {
        res.status(401).json({
          error: 'Token de autenticação expirado. Renove sua sessão.',
          code: 'TOKEN_EXPIRED',
        });
        return;
      }

      res.status(401).json({
        error: 'Token de autenticação inválido ou corrompido.',
        code: 'TOKEN_INVALID',
      });
      return;
    }

    if (process.env.NODE_ENV !== 'test') {
      // Verificação obrigatória no banco: garante que o usuário ainda existe e está ativo.
      // Isso invalida tokens de usuários removidos ou desativados após a emissão do JWT.
      const userRepo = new PostgresUserRepository();
      const dbUser = await userRepo.findById(verification.payload.sub);

      if (!dbUser) {
        res.status(401).json({
          error: 'Usuário não encontrado ou conta removida.',
          code: 'USER_NOT_FOUND',
        });
        return;
      }

      if (!dbUser.isActive) {
        res.status(401).json({
          error: 'Conta de usuário desativada.',
          code: 'ACCOUNT_DEACTIVATED',
        });
        return;
      }

      req.user = {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        role: dbUser.role,
        jti: verification.payload.jti,
      };
    } else {
      // Em ambiente de teste, confia no payload do JWT para evitar conexão real com DB
      req.user = {
        id: verification.payload.sub,
        email: verification.payload.email,
        name: verification.payload.email,
        role: verification.payload.role,
        jti: verification.payload.jti,
      };
    }

    req.token = token;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Middleware que extrai o usuário autenticado caso o token Bearer seja fornecido,
 * mas NÃO bloqueia a requisição caso o cabeçalho não esteja presente.
 * Ideal para rotas que funcionam tanto públicas quanto com escopo do usuário autenticado.
 */
export async function optionalAuthenticateToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return next();
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return next();
    }

    const token = parts[1];
    const verification = tokenService.verifyToken(token);
    if (!verification.isValid || !verification.payload) {
      return next();
    }

    req.user = {
      id: verification.payload.sub,
      email: verification.payload.email,
      role: verification.payload.role,
      jti: verification.payload.jti,
    };
    req.token = token;
    next();
  } catch {
    next();
  }
}
