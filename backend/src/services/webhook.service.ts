import crypto from 'node:crypto';
import { isIP } from 'node:net';
import { lookup } from 'node:dns/promises';
import { db } from '../database/db.js';
import { env } from '../config/env.js';

export const WEBHOOK_EVENT_TYPES = [
  'appointment.created',
  'appointment.updated',
  'appointment.status_changed',
  'appointment.deleted',
] as const;
export type WebhookEventType = (typeof WEBHOOK_EVENT_TYPES)[number];

export interface WebhookSubscription {
  id: string;
  url: string;
  eventTypes: WebhookEventType[];
  isActive: boolean;
  createdAt: string;
}

export interface StoredWebhookSubscription extends WebhookSubscription {
  userId: string;
  secretEncrypted: string;
}

function isPublicIp(address: string): boolean {
  if (isIP(address) === 4) {
    const [a, b] = address.split('.').map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 0 || b === 168)) ||
      (a === 198 && (b === 18 || b === 19 || b === 51)) ||
      (a === 203 && b === 0) ||
      (a === 100 && b >= 64 && b <= 127));
  }
  if (isIP(address) === 6) {
    const normalized = address.toLowerCase();
    // Accept only global unicast space (2000::/3), rejecting mapped IPv4,
    // transition mechanisms, documentation ranges, and special-use scopes.
    return /^[23]/.test(normalized) &&
      !normalized.startsWith('2001:db8:') &&
      !normalized.startsWith('2001:10:') &&
      !normalized.startsWith('2002:') &&
      !normalized.startsWith('2001:0:');
  }
  return false;
}

export async function assertSafeWebhookUrl(value: string): Promise<URL> {
  let url: URL;
  try { url = new URL(value); } catch { throw Object.assign(new Error('URL de webhook inválida.'), { statusCode: 400 }); }
  if (url.protocol !== 'https:' && !(env.nodeEnv !== 'production' && url.protocol === 'http:' && url.hostname === 'localhost')) {
    throw Object.assign(new Error('Webhooks devem usar HTTPS.'), { statusCode: 400 });
  }
  if (url.username || url.password || url.port === '0') {
    throw Object.assign(new Error('A URL do webhook contém dados ou porta inválidos.'), { statusCode: 400 });
  }
  const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) {
    if (env.nodeEnv === 'production') throw Object.assign(new Error('O destino do webhook não é público.'), { statusCode: 400 });
    return url;
  }
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => []);
  if (!addresses.length || addresses.some((entry) => !isPublicIp(entry.address))) {
    throw Object.assign(new Error('O destino do webhook deve resolver apenas para endereços públicos.'), { statusCode: 400 });
  }
  return url;
}

function encryptionKey(): Buffer {
  if (env.isProduction && env.webhookEncryptionKey.length < 32) {
    throw Object.assign(new Error('Configure WEBHOOK_ENCRYPTION_KEY com pelo menos 32 caracteres antes de usar webhooks.'), { statusCode: 503 });
  }
  return crypto.createHash('sha256').update(env.webhookEncryptionKey || env.jwtSecret).digest();
}

export function encryptWebhookSecret(secret: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), ciphertext].map((part) => part.toString('base64url')).join('.');
}

export function decryptWebhookSecret(encrypted: string): string {
  const [ivText, tagText, ciphertextText] = encrypted.split('.');
  const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(ivText, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagText, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(ciphertextText, 'base64url')), decipher.final()]).toString('utf8');
}

export class WebhookService {
  private ensureDbAvailable(): void {
    if (!db.isAvailable()) {
      throw Object.assign(
        new Error('Banco de dados PostgreSQL indisponível para operações de webhook.'),
        { statusCode: 503 },
      );
    }
  }

  public async create(userId: string, rawUrl: string, requestedEvents: string[]): Promise<WebhookSubscription & { secret: string }> {
    this.ensureDbAvailable();
    const url = await assertSafeWebhookUrl(rawUrl.trim());
    const eventTypes = [...new Set(requestedEvents)].filter(
      (event): event is WebhookEventType => WEBHOOK_EVENT_TYPES.includes(event as WebhookEventType),
    );
    if (!eventTypes.length || eventTypes.length !== new Set(requestedEvents).size) {
      throw Object.assign(new Error('Selecione eventos de webhook válidos.'), { statusCode: 400 });
    }

    const authorization = await db.query<{ allowed: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM clinic_memberships
         WHERE user_id = $1 AND status = 'ACTIVE' AND role IN ('OWNER', 'ADMIN')
       ) AS allowed`, [userId],
    );
    if (!authorization.rows[0]?.allowed) {
      throw Object.assign(new Error('A configuração de webhooks exige vínculo de proprietário ou administrador.'), { statusCode: 403 });
    }

    const secret = crypto.randomBytes(32).toString('base64url');
    const result = await db.query<WebhookSubscription>(
      `INSERT INTO webhook_subscriptions (user_id, url, secret_encrypted, event_types)
       VALUES ($1, $2, $3, $4::jsonb)
       RETURNING id, url, event_types AS "eventTypes", is_active AS "isActive", created_at AS "createdAt"`,
      [userId, url.toString(), encryptWebhookSecret(secret), JSON.stringify(eventTypes)],
    );
    return { ...result.rows[0], secret };
  }

  public async list(userId: string): Promise<WebhookSubscription[]> {
    this.ensureDbAvailable();
    const result = await db.query<WebhookSubscription>(
      `SELECT id, url, event_types AS "eventTypes", is_active AS "isActive", created_at AS "createdAt"
       FROM webhook_subscriptions WHERE user_id = $1 ORDER BY created_at DESC`, [userId],
    );
    return result.rows;
  }

  public async delete(userId: string, id: string): Promise<boolean> {
    this.ensureDbAvailable();
    const result = await db.query(
      'DELETE FROM webhook_subscriptions WHERE id = $1 AND user_id = $2', [id, userId],
    );
    return (result.rowCount || 0) > 0;
  }
}

export const webhookService = new WebhookService();
