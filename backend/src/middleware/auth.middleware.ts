import { Request, Response, NextFunction } from 'express';
import { tokenService } from '../services/token.service.js';
import { PostgresUserRepository } from '../repositories/postgres-user.repository.js';
import { InMemoryUserRepository } from '../repositories/in-memory-user.repository.js';
import type { IUserRepository } from '../repositories/user.repository.interface.js';
import { env } from '../config/env.js';
import type { User, UserRole } from '@vetcare/shared';

const AUTH_USER_CACHE_TTL_MS = 10_000;
const authUserCache = new Map<string, { user: User; expiresAt: number }>();

export function invalidateAuthUserCache(userId?: string): void {
  if (userId) {
    authUserCache.delete(userId);
  } else {
    authUserCache.clear();
  }
}

export const VALID_USER_ROLES: readonly UserRole[] = [
  'ADMIN',
  'VET',
  'RECEPTIONIST',
  'CLIENT',
] as const;

export const DEVELOPER_ATENDENTE_IDS: readonly string[] = [
  '665a1fe0-2309-45d2-be47-d3b40c8667d0',
  'aae1261c-22f5-4fa9-ad1b-1a9370702b38',
  '58f7208a-411b-44b2-8f84-3df94c447dc3',
] as const;

export const DEVELOPER_USER_IDS: readonly string[] = [
  '2add4fc1-8bd8-48c3-9aa4-144326d5a484', // Teste (atendente 665a1fe0-2309-45d2-be47-d3b40c8667d0)
  'b0ccdee1-fcec-4e66-8684-8dfba7764653', // Heitor C M (atendente aae1261c-22f5-4fa9-ad1b-1a9370702b38)
  'd6274bd3-fe9e-4a3b-b8d8-0f91709c51b3', // Arthur Steiner (atendente 58f7208a-411b-44b2-8f84-3df94c447dc3)
] as const;

/**
 * Verifica se o ID do usuário ou do atendente pertence à lista de desenvolvedores com acesso total.
 */
    export function isDeveloperUser(
      userId?: string | null,
      atendenteId?: string | null,
    ): boolean {
      const normalizedAtendenteId = atendenteId?.trim().toLowerCase();
      if (normalizedAtendenteId && DEVELOPER_ATENDENTE_IDS.includes(normalizedAtendenteId)) {
        return true;
      }

      const normalizedUserId = userId?.trim().toLowerCase();
      if (
        normalizedUserId &&
        (DEVELOPER_USER_IDS.includes(normalizedUserId) ||
          DEVELOPER_ATENDENTE_IDS.includes(normalizedUserId))
      ) {
        return true;
      }

      return false;
    }

    export interface AuthenticatedUser {
      id: string;
      atendenteId?: string;
      email: string;
      name?: string;
      role: UserRole;
      jti: string;
    }

    export interface AuthenticatedRequest extends Request {
      user?: AuthenticatedUser;
      token?: string;
    }

    let customUserRepository: IUserRepository | null = null;

    /** Permite injetar um repositório específico (útil em testes de integração). */
    export function setAuthUserRepository(repo: IUserRepository | null): void {
      customUserRepository = repo;
    }

    function getAuthUserRepository(): IUserRepository {
      if (customUserRepository) {
        return customUserRepository;
      }
      return env.isTest ? new InMemoryUserRepository() : new PostgresUserRepository();
    }

    /**
     * Normaliza e valida papéis contra os valores oficiais de UserRole.
     * Retorna null quando o valor for ausente, vazio ou desconhecido (fail-closed).
     */
    export function normalizeUserRole(role: unknown): UserRole | null {
      if (typeof role !== 'string') {
        return null;
      }
      const normalized = role.trim().toUpperCase();
      if ((VALID_USER_ROLES as readonly string[]).includes(normalized)) {
        return normalized as UserRole;
      }
      return null;
    }

    /**
     * Middleware de autorização por papel.
     * Exige autenticação prévia (401) e valida estritamente contra os papéis permitidos (403).
     */
    export function authorizeRoles(...roles: UserRole[]) {
      const allowedRoles = roles
        .map((role) => normalizeUserRole(role))
        .filter((role): role is UserRole => role !== null);

      return (
        req: AuthenticatedRequest,
        res: Response,
        next: NextFunction,
      ): void => {
        if (!req.user) {
          res.status(401).json({
            error: 'Autenticação necessária.',
            code: 'AUTH_REQUIRED',
          });
          return;
        }

          if (isDeveloperUser(req.user.id, req.user.atendenteId)) {
            next();
            return;
          }

          const currentRole = normalizeUserRole(req.user.role);
          if (!currentRole || allowedRoles.length === 0) {
            console.warn(
              `[Auth] Acesso negado por papel inválido ou ausente: ${req.method} ${req.originalUrl}`,
            );
            res.status(403).json({
              error: 'Você não tem permissão para esta operação.',
              code: 'FORBIDDEN',
            });
            return;
          }

          if (!allowedRoles.includes(currentRole)) {
            console.warn(
              `[Auth] Acesso negado (FORBIDDEN): ${req.method} ${req.originalUrl} role=${currentRole}`,
            );
            res.status(403).json({
              error: 'Você não tem permissão para esta operação.',
              code: 'FORBIDDEN',
            });
            return;
          }

          next();
        };
      }

      /**
       * Middleware que restringe a operação exclusivamente aos desenvolvedores autorizados.
       */
      export function authorizeDevelopers(
        req: AuthenticatedRequest,
        res: Response,
        next: NextFunction,
      ): void {
        if (!req.user) {
          res.status(401).json({
            error: 'Autenticação necessária.',
            code: 'AUTH_REQUIRED',
          });
          return;
        }

          if (!isDeveloperUser(req.user.id, req.user.atendenteId)) {
            console.warn(
              `[Auth] Acesso negado (DEVELOPER_ONLY): ${req.method} ${req.originalUrl} userId=${req.user.id} atendenteId=${req.user.atendenteId ?? 'none'}`,
            );
            res.status(403).json({
              error: 'Você não tem permissão para esta operação.',
              code: 'FORBIDDEN',
            });
            return;
          }

          next();
        }

        type AuthResolution =
          | { ok: true; user: AuthenticatedUser; token: string }
          | { ok: false; status: 401 | 403; code: string; error: string };

        async function resolveAuthContext(
          req: AuthenticatedRequest,
        ): Promise<AuthResolution> {
          const authHeader = req.headers.authorization;

          if (!authHeader) {
            return {
              ok: false,
              status: 401,
              code: 'AUTH_HEADER_MISSING',
              error: 'Cabeçalho de autorização não fornecido.',
            };
          }

          const parts = authHeader.trim().split(/\s+/);
          if (
            parts.length !== 2 ||
            parts[0].toLowerCase() !== 'bearer' ||
            !parts[1]
          ) {
            return {
              ok: false,
              status: 401,
              code: 'AUTH_HEADER_MALFORMED',
              error: 'Formato inválido. Utilize Bearer <token>.',
            };
          }

          const token = parts[1];
          const verification = tokenService.verifyToken(token);

          if (!verification.isValid || !verification.payload) {
            if (verification.isRevoked) {
              return {
                ok: false,
                status: 401,
                code: 'TOKEN_REVOKED',
                error: 'Sessão encerrada ou token revogado.',
              };
            }

            if (verification.isExpired) {
              return {
                ok: false,
                status: 401,
                code: 'TOKEN_EXPIRED',
                error: 'Token expirado. Renove sua sessão.',
              };
            }

            return {
              ok: false,
              status: 401,
              code: 'TOKEN_INVALID',
              error: 'Token inválido ou corrompido.',
            };
          }

          const payload = verification.payload;
          if (payload.jti && (await tokenService.isJtiRevokedPersistent(payload.jti))) {
            return {
              ok: false,
              status: 401,
              code: 'TOKEN_REVOKED',
              error: 'Sessão encerrada ou token revogado.',
            };
          }
          const useCache = !env.isTest && !customUserRepository;
          const cachedEntry = useCache ? authUserCache.get(payload.sub) : undefined;
          let dbUser: User | undefined;

          if (cachedEntry && cachedEntry.expiresAt > Date.now()) {
            dbUser = cachedEntry.user;
          } else {
            const userRepo = getAuthUserRepository();
            dbUser = (await userRepo.findById(payload.sub)) ?? undefined;
            if (useCache && dbUser) {
              authUserCache.set(payload.sub, {
                user: dbUser,
                expiresAt: Date.now() + AUTH_USER_CACHE_TTL_MS,
              });
            }
          }

          if (!dbUser) {
            return {
              ok: false,
              status: 401,
              code: 'USER_NOT_FOUND',
              error: 'Usuário não encontrado ou removido.',
            };
          }

          if (!dbUser.isActive) {
            return {
              ok: false,
              status: 401,
              code: 'ACCOUNT_DEACTIVATED',
              error: 'Conta desativada.',
            };
          }

          const isDev = isDeveloperUser(dbUser.id, dbUser.atendenteId);
          const authoritativeRole = normalizeUserRole(dbUser.role) ?? (isDev ? 'ADMIN' : null);
          if (!authoritativeRole) {
            console.warn(
              `[Auth] Usuário sem papel válido no banco: ${req.method} ${req.originalUrl}`,
            );
            return {
              ok: false,
              status: 403,
              code: 'FORBIDDEN',
              error: 'Você não tem permissão para esta operação.',
            };
          }

          return {
            ok: true,
            token,
            user: {
              id: dbUser.id,
              atendenteId: dbUser.atendenteId,
              email: dbUser.email,
              name: dbUser.name,
              role: authoritativeRole,
              jti: payload.jti,
            },
          };
        }

        /**
         * Valida o JWT e confirma a existência, situação ativa e papel atual
         * da conta do usuário no repositório de dados (fonte de verdade).
         */
        export async function authenticateToken(
          req: AuthenticatedRequest,
          res: Response,
          next: NextFunction,
        ): Promise<void> {
          try {
            const resolved = await resolveAuthContext(req);
            if (!resolved.ok) {
              res.status(resolved.status).json({
                error: resolved.error,
                code: resolved.code,
              });
              return;
            }

            req.user = resolved.user;
            req.token = resolved.token;
            next();
          } catch (error) {
            next(error);
          }
        }

        /**
         * Autenticação opcional.
         * Permite acesso público, mas identifica o usuário a partir do banco de dados
         * quando um token válido, ativo e com papel válido é fornecido.
         */
        export async function optionalAuthenticateToken(
          req: AuthenticatedRequest,
          _res: Response,
          next: NextFunction,
        ): Promise<void> {
          try {
            const resolved = await resolveAuthContext(req);
            if (resolved.ok) {
              req.user = resolved.user;
              req.token = resolved.token;
            }
            next();
          } catch (error) {
            next(error);
          }
        }
