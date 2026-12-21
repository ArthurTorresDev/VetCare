import type {
  RegisterUserDTO,
  LoginDTO,
  AuthResponse,
  RegistrationResponse,
  PublicUser,
} from '@vetcare/shared';
import {
  validateRegisterDTO,
  validateLoginDTO,
} from '@vetcare/shared';
import type { IUserRepository } from '../repositories/user.repository.interface.js';
import { InMemoryUserRepository } from '../repositories/in-memory-user.repository.js';
import { PostgresUserRepository } from '../repositories/postgres-user.repository.js';
import { AuditRepository } from '../repositories/audit.repository.js';
import { hashService, HashService } from './hash.service.js';
import { tokenService, TokenService } from './token.service.js';
import { env } from '../config/env.js';
import { emailVerificationService } from './email-verification.service.js';

export class AuthenticationError extends Error {
  public statusCode: number;
  public details?: string[];
  public code?: string;

  constructor(message: string, statusCode = 400, details?: string[], code?: string) {
    super(message);
    this.name = 'AuthenticationError';
    this.statusCode = statusCode;
    this.details = details;
    this.code = code;
  }
}

export class AuthService {
  private userRepo: IUserRepository;
  private auditRepo: AuditRepository;
  private hasher: HashService;
  private tokenizer: TokenService;

  constructor(
    userRepo?: IUserRepository,
    auditRepo: AuditRepository = new AuditRepository(),
    hasher: HashService = hashService,
    tokenizer: TokenService = tokenService,
  ) {
    this.userRepo = userRepo ?? (env.isTest ? new InMemoryUserRepository() : new PostgresUserRepository());
    this.auditRepo = auditRepo;
    this.hasher = hasher;
    this.tokenizer = tokenizer;
  }

  /**
   * Converte a entidade interna User em PublicUser para nunca expor a senha ou hash
   */
  public toPublicUser(user: {
    id: string;
    name: string;
    email: string;
    role: any;
    phone?: string;
    isActive: boolean;
    emailVerified?: boolean;
    createdAt: string;
    updatedAt: string;
    lastLoginAt?: string;
  }): PublicUser {
    const { id, name, email, role, phone, isActive, emailVerified, createdAt, updatedAt, lastLoginAt } = user;
    return { id, name, email, role, phone, isActive, emailVerified, createdAt, updatedAt, lastLoginAt };
  }

  /**
   * Registra uma nova conta de usuário no sistema
   */
  public async register(
    dto: RegisterUserDTO,
    context?: { ip?: string; userAgent?: string },
  ): Promise<RegistrationResponse> {
    const validation = validateRegisterDTO(dto);
    if (!validation.isValid || !validation.sanitized) {
      throw new AuthenticationError(
        'Dados de cadastro inválidos.',
        400,
        validation.errors,
      );
    }

    const sanitized = validation.sanitized;

    if (env.isProduction && (!env.emailDeliveryUrl || !env.emailDeliveryToken)) {
      throw new AuthenticationError('O cadastro exige um provedor de e-mail transacional configurado.', 503);
    }

    // Verificar se e-mail já existe
    const existing = await this.userRepo.findByEmail(sanitized.email);
    if (existing) {
      throw new AuthenticationError('O e-mail informado já está em uso.', 409);
    }

    // Gerar hash seguro da senha
    const passwordHash = await this.hasher.hash(sanitized.password);

    // Salvar usuário
    const createdUser = await this.userRepo.create({
      name: sanitized.name,
      email: sanitized.email,
      passwordHash,
      // Public self-registration must never grant staff or administrator access.
      role: 'CLIENT',
      phone: sanitized.phone,
      isActive: true,
      emailVerified: !env.isProduction,
    });

    if (env.isProduction) {
      await emailVerificationService.issue(createdUser.id, createdUser.email, createdUser.name);
      this.auditRepo.log({
        userId: createdUser.id,
        action: 'REGISTER', targetId: createdUser.id, targetType: 'USER', user: createdUser.email,
        details: `Conta criada aguardando confirmação de e-mail [IP: ${context?.ip || 'local'}]`,
      });
      return { verificationRequired: true, email: createdUser.email };
    }

    // Gerar token de autenticação
    const tokenData = this.tokenizer.generateToken({
      id: createdUser.id,
      email: createdUser.email,
      role: createdUser.role,
    });

    // Registrar log de auditoria
    this.auditRepo.log({
      userId: createdUser.id,
      action: 'REGISTER',
      targetId: createdUser.id,
      targetType: 'USER',
      user: createdUser.email,
      details: `Novo usuário registrado: ${createdUser.name} (${createdUser.email}) [IP: ${context?.ip || 'local'}]`,
    });

    return {
      user: this.toPublicUser(createdUser),
      token: tokenData.token,
      expiresIn: tokenData.expiresIn,
      tokenType: 'Bearer',
    };
  }

  public async verifyEmail(email: string, code: string): Promise<AuthResponse> {
    const user = await this.userRepo.findByEmail(email.trim().toLowerCase());
    if (!user || user.emailVerified === true || !await emailVerificationService.verify(user.id, code)) {
      throw new AuthenticationError('Código inválido ou expirado. Solicite um novo código.', 400);
    }
    const verifiedUser = await this.userRepo.findById(user.id);
    if (!verifiedUser) throw new AuthenticationError('Conta não encontrada.', 404);
    const tokenData = this.tokenizer.generateToken({ id: verifiedUser.id, email: verifiedUser.email, role: verifiedUser.role });
    return {
      user: this.toPublicUser(verifiedUser), token: tokenData.token,
      expiresIn: tokenData.expiresIn, tokenType: 'Bearer',
    };
  }

  public async resendEmailVerification(email: string): Promise<void> {
    if (!env.emailDeliveryUrl || !env.emailDeliveryToken) {
      throw new AuthenticationError('O provedor de e-mail transacional não está configurado.', 503);
    }
    const user = await this.userRepo.findByEmail(email.trim().toLowerCase());
    if (user && user.emailVerified !== true) {
      await emailVerificationService.issue(user.id, user.email, user.name);
    }
  }

  /**
   * Autentica o usuário com proteção contra enumeração e timing attacks
   */
  public async login(
    dto: LoginDTO,
    context?: { ip?: string; userAgent?: string },
  ): Promise<AuthResponse> {
    const validation = validateLoginDTO(dto);
    if (!validation.isValid || !validation.sanitized) {
      throw new AuthenticationError(
        'Dados de login inválidos.',
        400,
        validation.errors,
      );
    }

    const { email, password } = validation.sanitized;
    const user = await this.userRepo.findByEmail(email);

    if (!user) {
      // Proteção contra enumeração de usuários por timing attack
      await this.hasher.dummyCompare();
      throw new AuthenticationError('Credenciais inválidas.', 401);
    }

    // Verificação de senha em tempo constante antes de revelar status da conta
    const isPasswordValid = await this.hasher.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new AuthenticationError('Credenciais inválidas.', 401);
    }

    if (!user.isActive) {
      throw new AuthenticationError('Esta conta de usuário está desativada.', 403);
    }

    if (user.emailVerified === false) {
      throw new AuthenticationError(
        'Confirme seu e-mail para acessar a conta.',
        403,
        undefined,
        'EMAIL_NOT_VERIFIED',
      );
    }

    // Atualizar último login
    const nowIso = new Date().toISOString();
    await this.userRepo.update(user.id, { lastLoginAt: nowIso });
    user.lastLoginAt = nowIso;

    // Gerar token de autenticação
    const tokenData = this.tokenizer.generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    // Registrar log de auditoria
    this.auditRepo.log({
      userId: user.id,
      action: 'LOGIN',
      targetId: user.id,
      targetType: 'AUTH',
      user: user.email,
      details: `Login bem-sucedido: ${user.name} (${user.email}) [IP: ${context?.ip || 'local'}]`,
    });

    return {
      user: this.toPublicUser(user),
      token: tokenData.token,
      expiresIn: tokenData.expiresIn,
      tokenType: 'Bearer',
    };
  }

  /**
   * Encerra a sessão atual e invalida o token
   */
  public async logout(
    token: string,
    userId: string,
    userEmail: string,
    context?: { ip?: string },
  ): Promise<{ message: string }> {
    this.tokenizer.revokeToken(token);

    this.auditRepo.log({
      userId,
      action: 'LOGOUT',
      targetId: userId,
      targetType: 'AUTH',
      user: userEmail,
      details: `Logout efetuado com sucesso. Token revogado. [IP: ${context?.ip || 'local'}]`,
    });

    return { message: 'Sessão encerrada com sucesso.' };
  }
}
