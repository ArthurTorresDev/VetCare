import crypto from 'node:crypto';
import { db } from '../database/db.js';
import { env } from '../config/env.js';
import { createIdempotencyKey, enqueueOutboxEvent } from './outbox.service.js';

export class EmailVerificationService {
  private hashCode(userId: string, code: string): string {
    return crypto.createHmac('sha256', env.jwtSecret).update(`${userId}:${code}`).digest('hex');
  }

  public async issue(userId: string, email: string, name: string): Promise<void> {
    const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
    await db.transaction(async (transaction) => {
      await transaction.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`email-verification:${userId}`]);
      const current = await transaction.query<{ createdAt: string }>(
        'SELECT created_at AS "createdAt" FROM contact_verifications WHERE user_id = $1', [userId],
      );
      if (current.rows[0] && Date.now() - new Date(current.rows[0].createdAt).getTime() < 60_000) {
        throw Object.assign(new Error('Aguarde um minuto antes de solicitar outro código.'), { statusCode: 429 });
      }
      const challenge = await transaction.query<{ generation: number }>(
        `INSERT INTO contact_verifications (user_id, code_hash, generation, attempts, expires_at, consumed_at)
         VALUES ($1, $2, 1, 0, NOW() + INTERVAL '15 minutes', NULL)
         ON CONFLICT (user_id) DO UPDATE SET
           code_hash = EXCLUDED.code_hash,
           generation = contact_verifications.generation + 1,
           attempts = 0,
           expires_at = EXCLUDED.expires_at,
           consumed_at = NULL,
           created_at = NOW()
         RETURNING generation`,
        [userId, this.hashCode(userId, code)],
      );
      const generation = challenge.rows[0].generation;
      await enqueueOutboxEvent(transaction, {
        eventType: 'email.delivery.requested',
        aggregateType: 'USER',
        aggregateId: userId,
        userId,
        idempotencyKey: createIdempotencyKey('email-verification', userId, generation),
        payload: {
          kind: 'contact_verification',
          to: email,
          recipientName: name,
          subject: 'Confirme seu e-mail no VetCare',
          body: `Olá ${name},\n\nSeu código de confirmação do VetCare é: ${code}\n\nEle expira em 15 minutos. Se você não criou esta conta, ignore esta mensagem.`,
        },
      });
    });
  }

  public async verify(userId: string, rawCode: string): Promise<boolean> {
    const code = rawCode.trim();
    if (!/^\d{6}$/.test(code)) return false;
    return db.transaction(async (transaction) => {
      const result = await transaction.query<{
        codeHash: string; attempts: number; expiresAt: string; consumedAt?: string;
      }>(
        `SELECT code_hash AS "codeHash", attempts, expires_at AS "expiresAt", consumed_at AS "consumedAt"
         FROM contact_verifications WHERE user_id = $1 FOR UPDATE`, [userId],
      );
      const challenge = result.rows[0];
      if (!challenge || challenge.consumedAt || challenge.attempts >= 5 || new Date(challenge.expiresAt).getTime() <= Date.now()) {
        return false;
      }
      const expected = Buffer.from(challenge.codeHash, 'hex');
      const actual = Buffer.from(this.hashCode(userId, code), 'hex');
      if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
        await transaction.query(
          'UPDATE contact_verifications SET attempts = attempts + 1 WHERE user_id = $1', [userId],
        );
        return false;
      }
      await transaction.query(
        'UPDATE contact_verifications SET consumed_at = NOW() WHERE user_id = $1', [userId],
      );
      await transaction.query('UPDATE users SET email_verified = TRUE, updated_at = NOW() WHERE id = $1', [userId]);
      return true;
    });
  }
}

export const emailVerificationService = new EmailVerificationService();
