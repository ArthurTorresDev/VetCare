import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config as loadDotenv } from 'dotenv';

const envFile = [resolve(process.cwd(), '.env'), resolve(process.cwd(), '../.env')].find(existsSync);
if (envFile) {
  loadDotenv({ path: envFile });
}

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

if (isProduction && (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 32)) {
  throw new Error(
    'JWT_SECRET não definida ou muito curta. Configure uma chave secreta forte (mínimo de 32 caracteres) nas variáveis de ambiente de produção.',
  );
}

/**
 * Configuração centralizada de variáveis de ambiente com validação e defaults seguros
 */
export const env = {
  port: Number(process.env.API_PORT || process.env.PORT) || 4000,
  nodeEnv,
  isProduction,
  isTest: nodeEnv === 'test',

  // Autenticação e Segurança
  jwtSecret: process.env.JWT_SECRET || 'vetcare-dev-super-secret-jwt-key-min32chars-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS) || 12,
  emergencyContactPhone: process.env.EMERGENCY_CONTACT_PHONE || '',
  emailDeliveryUrl: process.env.EMAIL_DELIVERY_URL || '',
  emailDeliveryToken: process.env.EMAIL_DELIVERY_TOKEN || '',
  webhookEncryptionKey: process.env.WEBHOOK_ENCRYPTION_KEY || '',

  // Rate Limiting
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutos
  rateLimitMaxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 10, // 10 tentativas por janela para auth

  // Banco de Dados
  databaseUrl: process.env.DATABASE_URL,
  databaseSslCa: process.env.DATABASE_SSL_CA
    ? process.env.DATABASE_SSL_CA.replace(/\\n/g, '\n')
    : undefined,
  databaseSslCaPath: process.env.DATABASE_SSL_CA_PATH
    ? resolve(process.cwd(), process.env.DATABASE_SSL_CA_PATH)
    : [
      resolve(process.cwd(), 'certs/prod-ca-2021.crt'),
      resolve(process.cwd(), 'backend/certs/prod-ca-2021.crt'),
    ].find(existsSync),

  // Supabase (Backend & Storage)
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '',
  supabaseBucketPetFotos: process.env.SUPABASE_BUCKET_PET_FOTOS || 'pet-fotos',

  // Mercado Pago Billing
  mercadoPagoAccessToken: process.env.MERCADOPAGO_ACCESS_TOKEN || '',
  mercadoPagoWebhookSecret: process.env.MERCADOPAGO_WEBHOOK_SECRET || '',
  mercadoPagoApiBaseUrl: (process.env.MERCADOPAGO_API_BASE_URL || 'https://api.mercadopago.com').replace(/\/+$/, ''),
  mercadoPagoNotificationUrl: process.env.MERCADOPAGO_NOTIFICATION_URL || '',
  mercadoPagoSandbox: process.env.MERCADOPAGO_SANDBOX === 'true',
  billingSuccessUrl: process.env.BILLING_SUCCESS_URL || 'http://localhost:3000/app?billing=success',
  billingPendingUrl: process.env.BILLING_PENDING_URL || 'http://localhost:3000/app?billing=pending',
  billingFailureUrl: process.env.BILLING_FAILURE_URL || 'http://localhost:3000/app?billing=failure',

  // CORS
  allowedOrigins: (process.env.CORS_ALLOWED_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean),
};
