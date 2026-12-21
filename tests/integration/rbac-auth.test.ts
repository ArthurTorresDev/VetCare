import { describe, it, expect, beforeEach, vi } from 'vitest';
import { EventEmitter } from 'node:events';
import crypto from 'node:crypto';
import app from '../../backend/src/app.js';
import { InMemoryStore } from '../../backend/src/models/in-memory.store.js';
import { InMemoryUserRepository } from '../../backend/src/repositories/in-memory-user.repository.js';
import { PostgresUserRepository } from '../../backend/src/repositories/postgres-user.repository.js';
import type { IDbPool } from '../../backend/src/database/db.js';
import { tokenService, TokenBlacklistStore } from '../../backend/src/services/token.service.js';
import { authConfig } from '../../backend/src/config/auth.config.js';
import {
  authorizeRoles,
  optionalAuthenticateToken,
  normalizeUserRole,
  type AuthenticatedRequest,
} from '../../backend/src/middleware/auth.middleware.js';
import { subscriptionService } from '../../backend/src/services/subscription.service.js';
import type { UserRole } from '@vetcare/shared';

function dispatch(
  method: string,
  url: string,
  options: {
    headers?: Record<string, string>;
    body?: unknown;
  } = {},
): Promise<{ status: number; headers: Record<string, unknown>; body: any }> {
  return new Promise((resolve) => {
    const req: any = new EventEmitter();
    req.method = method.toUpperCase();
    req.url = url;
    req.originalUrl = url;
    const normalizedHeaders = Object.fromEntries(
      Object.entries(options.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]),
    );
    req.headers = {
      'content-type': 'application/json',
      ...normalizedHeaders,
    };
    req.socket = { remoteAddress: '127.0.0.1' };
    req.body = options.body;

    const resHeaders: Record<string, unknown> = {};
    let statusCode = 200;
    let responseBody = '';

    const res: any = new EventEmitter();
    res.setHeader = (k: string, v: unknown) => {
      resHeaders[k.toLowerCase()] = v;
      return res;
    };
    res.getHeader = (k: string) => resHeaders[k.toLowerCase()];
    res.status = (code: number) => {
      statusCode = code;
      return res;
    };
    res.json = (data: unknown) => {
      res.setHeader('content-type', 'application/json');
      resolve({ status: statusCode, headers: resHeaders, body: data });
      return res;
    };
    res.send = (data: unknown) => {
      let parsed = data;
      if (typeof data === 'string') {
        try {
          parsed = JSON.parse(data);
        } catch {
          // plain text
        }
      }
      resolve({ status: statusCode, headers: resHeaders, body: parsed });
      return res;
    };
    res.end = (data?: unknown) => {
      if (data) responseBody = String(data);
      resolve({ status: statusCode, headers: resHeaders, body: responseBody });
      return res;
    };

    app.handle(req, res, (err: any) => {
      if (err) {
        resolve({
          status: err.statusCode || 500,
          headers: resHeaders,
          body: { error: err.message },
        });
      }
    });
  });
}

function createSignedToken(payloadOverride: Record<string, unknown>): string {
  const headerB64 = Buffer.from(
    JSON.stringify({ alg: authConfig.jwt.algorithm, typ: 'JWT' }),
  )
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const payloadB64 = Buffer.from(JSON.stringify(payloadOverride))
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const dataToSign = `${headerB64}.${payloadB64}`;
  const sigB64 = crypto
    .createHmac('sha256', authConfig.jwt.secret)
    .update(dataToSign)
    .digest()
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  return `${dataToSign}.${sigB64}`;
}

describe('Auditoria de Autenticação, RBAC e Fluxo Completo', () => {
  let userRepo: InMemoryUserRepository;

  beforeEach(() => {
    InMemoryStore.getInstance().reset();
    TokenBlacklistStore.getInstance().clear();
    userRepo = new InMemoryUserRepository();
  });

  function createUserWithToken(role: UserRole, isActive = true) {
    const user = userRepo.create({
      name: `User ${role}`,
      email: `${role.toLowerCase()}-${crypto.randomUUID().slice(0, 6)}@vetcare.com`,
      passwordHash: 'hashed-password',
      role,
      isActive,
    });
    const { token } = tokenService.generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });
    return { user, token };
  }

  it('1. Usuário não autenticado recebe HTTP 401 em rotas protegidas', async () => {
    const res = await dispatch('POST', '/api/services', {
      body: { name: 'Consulta', category: 'CONSULTA', durationMinutes: 30 },
    });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('AUTH_HEADER_MISSING');
  });

  it('2. Token inválido recebe HTTP 401', async () => {
    const res = await dispatch('GET', '/api/services', {
      headers: { Authorization: 'Bearer token.invalido.assinatura' },
    });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('TOKEN_INVALID');
  });

  it('3. Token expirado recebe HTTP 401', async () => {
    const user = userRepo.create({
      name: 'Expirado',
      email: 'expirado@vetcare.com',
      passwordHash: 'hash',
      role: 'ADMIN',
      isActive: true,
    });
    const now = Math.floor(Date.now() / 1000);
    const expiredToken = createSignedToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      jti: crypto.randomUUID(),
      iat: now - 7200,
      exp: now - 10,
    });

    const res = await dispatch('GET', '/api/services', {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('TOKEN_EXPIRED');
  });

  it('4. Usuário removido do banco recebe HTTP 401 mesmo com token válido', async () => {
    const { user, token } = createUserWithToken('ADMIN');
    userRepo.delete(user.id);

    const res = await dispatch('GET', '/api/services', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('USER_NOT_FOUND');
  });

  it('5. Usuário desativado no banco recebe HTTP 401 mesmo com token válido', async () => {
    const { user, token } = createUserWithToken('ADMIN');
    userRepo.update(user.id, { isActive: false });

    const res = await dispatch('GET', '/api/services', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('ACCOUNT_DEACTIVATED');
  });

  it('6. Usuário autenticado (CLIENT) não pode fazer auto-upgrade, mas cria serviço quando no plano Básico', async () => {
    const { user, token } = createUserWithToken('CLIENT');

    const selfUpgradeRes = await dispatch('PATCH', '/api/subscription/plan', {
      headers: { Authorization: `Bearer ${token}` },
      body: { plan: 'BASIC' },
    });
    expect(selfUpgradeRes.status).toBe(403);
    expect(selfUpgradeRes.body.code).toBe('FORBIDDEN');

    await subscriptionService.changePlan(user.id, 'BASIC');

    const res = await dispatch('POST', '/api/services', {
      headers: { Authorization: `Bearer ${token}` },
      body: {
        name: 'Consulta Clínica Geral',
        category: 'CONSULTA',
        durationMinutes: 30,
        price: 150,
      },
    });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Consulta Clínica Geral');
  });

  it('6b. RECEPTIONIST não pode fazer auto-upgrade, mas faz CRUD completo de serviços no plano Básico', async () => {
    const { user, token } = createUserWithToken('RECEPTIONIST');

    const selfUpgradeRes = await dispatch('PATCH', '/api/subscription/plan', {
      headers: { Authorization: `Bearer ${token}` },
      body: { plan: 'BASIC' },
    });
    expect(selfUpgradeRes.status).toBe(403);
    expect(selfUpgradeRes.body.code).toBe('FORBIDDEN');

    await subscriptionService.changePlan(user.id, 'BASIC');

    const createRes = await dispatch('POST', '/api/services', {
      headers: { Authorization: `Bearer ${token}` },
      body: {
        name: 'Banho e Tosa',
        category: 'BANHO_TOSA',
        durationMinutes: 60,
        price: 90,
      },
    });
    expect(createRes.status).toBe(201);
    const serviceId = createRes.body.id;

    const getRes = await dispatch('GET', `/api/services/${serviceId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(getRes.status).toBe(200);

    const patchRes = await dispatch('PATCH', `/api/services/${serviceId}`, {
      headers: { Authorization: `Bearer ${token}` },
      body: { price: 110 },
    });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.price).toBe(110);

    const deleteRes = await dispatch('DELETE', `/api/services/${serviceId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(deleteRes.status).toBe(200);
  });

  it('7. Usuário com papel não autorizado recebe HTTP 403 sem vazar dados internos de debug', async () => {
    const { token: clientToken } = createUserWithToken('CLIENT');
    const { token: vetToken } = createUserWithToken('VET');

    const auditRes = await dispatch('GET', '/api/audit-logs', {
      headers: { Authorization: `Bearer ${clientToken}` },
    });
    expect(auditRes.status).toBe(403);
    expect(auditRes.body.code).toBe('FORBIDDEN');
    expect(auditRes.body.debug).toBeUndefined();

    const vetAuditRes = await dispatch('GET', '/api/audit-logs', {
      headers: { Authorization: `Bearer ${vetToken}` },
    });
    expect(vetAuditRes.status).toBe(403);
    expect(vetAuditRes.body.code).toBe('FORBIDDEN');
  });

  it('8. Administrador recebe apenas as permissões previstas e não ganha acesso implícito onde não listado', () => {
    const middlewareOnlyVet = authorizeRoles('VET');
    const req = {
      user: { id: '1', email: 'admin@vetcare.com', role: 'ADMIN' as UserRole, jti: 'j1' },
      method: 'GET',
      originalUrl: '/api/vet-only',
    } as AuthenticatedRequest;

    let statusCode = 0;
    let body: any = null;
    const res: any = {
      status(code: number) {
        statusCode = code;
        return {
          json(payload: unknown) {
            body = payload;
          },
        };
      },
    };
    let nextCalled = false;

    middlewareOnlyVet(req, res, () => {
      nextCalled = true;
    });

    expect(nextCalled).toBe(false);
    expect(statusCode).toBe(403);
    expect(body.code).toBe('FORBIDDEN');
  });

  it('9. Alteração de papel no banco é refletida imediatamente mesmo com JWT antigo', async () => {
    const { user, token } = createUserWithToken('CLIENT');

    // Como CLIENT, não pode acessar /api/atendimentos
    const deniedRes = await dispatch('GET', '/api/atendimentos', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(deniedRes.status).toBe(403);

    // Promovido para VET no banco (mesmo sem renovar o JWT)
    userRepo.update(user.id, { role: 'VET' });

    const allowedRes = await dispatch('GET', '/api/atendimentos', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(allowedRes.status).toBe(200);

    // Rebaixado de volta para CLIENT no banco
    userRepo.update(user.id, { role: 'CLIENT' });

    const revokedRes = await dispatch('GET', '/api/atendimentos', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(revokedRes.status).toBe(403);
  });

  it('10. Normalização e validação de papéis rejeita valores inválidos ou vazios', () => {
    expect(normalizeUserRole(' admin ')).toBe('ADMIN');
    expect(normalizeUserRole('vet')).toBe('VET');
    expect(normalizeUserRole('RECEPTIONIST')).toBe('RECEPTIONIST');
    expect(normalizeUserRole('client')).toBe('CLIENT');
    expect(normalizeUserRole('')).toBeNull();
    expect(normalizeUserRole('SUPERADMIN')).toBeNull();
    expect(normalizeUserRole(undefined)).toBeNull();
  });

  it('11. Rotas públicas continuam funcionando sem autenticação', async () => {
    const docsRes = await dispatch('GET', '/api/docs/openapi.json');
    expect(docsRes.status).toBe(200);
    expect(docsRes.body.openapi).toBe('3.0.3');

    const holidayStatusRes = await dispatch('GET', '/api/google-Calendario/status');
    expect(holidayStatusRes.status).toBe(200);
  });

  it('12. Autenticação opcional identifica usuário ativo e ignora tokens inválidos/inativos', async () => {
    const { user, token } = createUserWithToken('RECEPTIONIST');

    // Sem token -> segue sem req.user
    const reqNoToken: any = { headers: {} };
    let nextCount = 0;
    await optionalAuthenticateToken(reqNoToken, {} as any, () => {
      nextCount++;
    });
    expect(nextCount).toBe(1);
    expect(reqNoToken.user).toBeUndefined();

    // Com token válido -> injeta req.user com papel do banco
    const reqValid: any = { headers: { authorization: `Bearer ${token}` } };
    await optionalAuthenticateToken(reqValid, {} as any, () => {
      nextCount++;
    });
    expect(nextCount).toBe(2);
    expect(reqValid.user?.id).toBe(user.id);
    expect(reqValid.user?.role).toBe('RECEPTIONIST');

    // Usuário desativado -> ignora token e não injeta req.user
    userRepo.update(user.id, { isActive: false });
    const reqInactive: any = { headers: { authorization: `Bearer ${token}` } };
    await optionalAuthenticateToken(reqInactive, {} as any, () => {
      nextCount++;
    });
    expect(nextCount).toBe(3);
    expect(reqInactive.user).toBeUndefined();
  });

  it('13. PostgresUserRepository.findById não filtra usuários inativos nem exige registro prévio em veterinario/atendente', async () => {
    const query = vi.fn().mockResolvedValue({
      rows: [
        {
          id: 'usr-vet-1',
          name: 'Dr. Teste',
          email: 'vet@vetcare.com',
          passwordHash: 'hash',
          role: 'VET',
          isActive: false,
        },
      ],
    });
    const pgRepo = new PostgresUserRepository({ query } as unknown as IDbPool);
    const found = await pgRepo.findById('usr-vet-1');

    expect(found).not.toBeNull();
    expect(found?.isActive).toBe(false);
    const sqlExecuted = query.mock.calls[0][0] as string;
    expect(sqlExecuted).not.toContain('u.is_active = TRUE');
    expect(sqlExecuted).not.toContain('EXISTS (SELECT 1 FROM veterinario');
  });
});
