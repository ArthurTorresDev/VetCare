import crypto from 'node:crypto';
import { db } from '../database/db.js';
import { assertSafeWebhookUrl, decryptWebhookSecret, type StoredWebhookSubscription, type WebhookEventType } from './webhook.service.js';
import { env } from '../config/env.js';

interface ClaimedOutboxEvent {
  id: string;
  eventType: string;
  aggregateType: string;
  aggregateId: string;
  userId?: string;
  idempotencyKey: string;
  payload: Record<string, unknown>;
  attempts: number;
  createdAt: string;
}

const TRANSIENT_ERROR_CODES = new Set([
  'ENOTFOUND',
  'ECONNRESET',
  'ECONNREFUSED',
  'ETIMEDOUT',
  'EAI_AGAIN',
  'EHOSTUNREACH',
  'ENETUNREACH',
  '57P01',
  '57P02',
  '57P03',
  '08000',
  '08003',
  '08006',
]);

function isTransientDbError(error: unknown): boolean {
  const code = (error as { code?: string })?.code;
  if (code && TRANSIENT_ERROR_CODES.has(code)) return true;
  const message = error instanceof Error ? error.message : String(error);
  return /ECONNRESET|ENOTFOUND|ETIMEDOUT|EAI_AGAIN|Connection terminated/i.test(message);
}

const BASE_POLL_MS = env.isProduction ? 5_000 : 10_000;
const BURST_POLL_MS = 500;
const MAX_BACKOFF_MS = 60_000;
const ERROR_LOG_THROTTLE_MS = 60_000;

export class OutboxWorker {
  private timer: NodeJS.Timeout | null = null;
  private active = false;
  private running = false;
  private lastPruneAt = 0;
  private consecutiveFailures = 0;
  private lastErrorLogAt = 0;
  private pausedForMissingTable = false;

  public start(): void {
    if (this.active) return;
    this.active = true;
    this.pausedForMissingTable = false;
    this.scheduleNext(0);
  }

  public stop(): void {
    this.active = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private scheduleNext(delayMs: number): void {
    if (!this.active || this.pausedForMissingTable) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.drain().then((processedCount) => {
        if (!this.active || this.pausedForMissingTable) return;
        if (this.consecutiveFailures > 0) {
          const backoffMs = Math.min(MAX_BACKOFF_MS, 5_000 * 2 ** (this.consecutiveFailures - 1));
          this.scheduleNext(backoffMs);
          return;
        }
        this.scheduleNext(processedCount > 0 ? BURST_POLL_MS : BASE_POLL_MS);
      });
    }, delayMs);
    this.timer.unref();
  }

  public async drain(): Promise<number> {
    if (this.running || !db.isAvailable()) return 0;
    this.running = true;
    try {
      if (Date.now() - this.lastPruneAt > 60 * 60_000) {
        await db.query('DELETE FROM api_rate_limits WHERE expires_at < NOW()');
        this.lastPruneAt = Date.now();
      }
      const claimed = await db.transaction(async (transaction) => transaction.query<ClaimedOutboxEvent>(
        `WITH next_events AS (
           SELECT id FROM outbox_events
           WHERE ((status = 'PENDING' AND available_at <= NOW())
              OR (status = 'PROCESSING' AND locked_at < NOW() - INTERVAL '5 minutes'))
             AND (event_type NOT IN ('notification.email.requested', 'email.delivery.requested') OR $1::boolean)
           ORDER BY available_at, created_at
           FOR UPDATE SKIP LOCKED LIMIT 25
         )
         UPDATE outbox_events e
         SET status = 'PROCESSING', attempts = e.attempts + 1, locked_at = NOW(), last_error = NULL
         FROM next_events n WHERE e.id = n.id
         RETURNING e.id, e.event_type AS "eventType", e.aggregate_type AS "aggregateType",
                   e.aggregate_id AS "aggregateId", e.user_id AS "userId",
                   e.idempotency_key AS "idempotencyKey", e.payload,
                   e.attempts, e.created_at AS "createdAt"`,
        [Boolean(env.emailDeliveryUrl && env.emailDeliveryToken)],
      ));

      if (this.consecutiveFailures > 0) {
        console.info('[OutboxWorker] Conexão com o PostgreSQL restabelecida.');
        this.consecutiveFailures = 0;
        this.lastErrorLogAt = 0;
      }

      for (const event of claimed.rows) await this.process(event);
      return claimed.rows.length;
    } catch (error) {
      if ((error as { code?: string })?.code === '42P01') {
        console.warn(
          '[OutboxWorker] Tabelas de outbox/rate-limit não encontradas (PostgreSQL 42P01). Aplique as migrações e reinicie a API. Worker pausado nesta instância.',
        );
        this.pausedForMissingTable = true;
        this.stop();
        return 0;
      }

      this.consecutiveFailures += 1;
      const now = Date.now();
      const shouldLog = this.consecutiveFailures === 1 || now - this.lastErrorLogAt >= ERROR_LOG_THROTTLE_MS;

      if (shouldLog) {
        this.lastErrorLogAt = now;
        const nextRetrySec = Math.round(
          Math.min(MAX_BACKOFF_MS, 5_000 * 2 ** (this.consecutiveFailures - 1)) / 1000,
        );
        if (isTransientDbError(error)) {
          const code = (error as { code?: string })?.code ?? 'NETWORK';
          console.warn(
            `[OutboxWorker] Banco temporariamente indisponível (${code}). Tentativa #${this.consecutiveFailures}; nova tentativa em ${nextRetrySec}s.`,
          );
        } else {
          console.error('[OutboxWorker] Falha ao buscar eventos pendentes.', error);
        }
      }
      return 0;
    } finally {
      this.running = false;
    }
  }

  private async process(event: ClaimedOutboxEvent): Promise<void> {
    try {
      if (event.eventType === 'notification.email.requested' || event.eventType === 'email.delivery.requested') {
        await this.deliverEmail(event);
      } else if (event.eventType.startsWith('appointment.')) {
        await this.deliverWebhooks(event);
      } else {
        throw new Error(`Evento de outbox não suportado: ${event.eventType}`);
      }
      await db.query(
        `UPDATE outbox_events SET status = 'DELIVERED', processed_at = NOW(), locked_at = NULL
         WHERE id = $1 AND status = 'PROCESSING'`, [event.id],
      );
    } catch (error) {
      const message = error instanceof Error ? error.message.slice(0, 2000) : 'Falha desconhecida na entrega.';
      const delaySeconds = Math.min(21_600, 2 ** Math.min(event.attempts, 14) * 5);
      await db.query(
        `UPDATE outbox_events
         SET status = CASE WHEN attempts >= 8 THEN 'FAILED' ELSE 'PENDING' END,
             available_at = NOW() + make_interval(secs => $2), locked_at = NULL, last_error = $3
         WHERE id = $1 AND status = 'PROCESSING'`,
        [event.id, delaySeconds, message],
      );
    }
  }

  private async deliverEmail(event: ClaimedOutboxEvent): Promise<void> {
    if (!env.emailDeliveryUrl || !env.emailDeliveryToken) {
      throw new Error('Serviço externo de e-mail não configurado.');
    }
    const response = await fetch(env.emailDeliveryUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.emailDeliveryToken}`,
        'Idempotency-Key': event.idempotencyKey,
      },
      body: JSON.stringify({ ...event.payload, idempotencyKey: event.idempotencyKey }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`Falha ao enviar e-mail (HTTP ${response.status}).`);
  }

  private async deliverWebhooks(event: ClaimedOutboxEvent): Promise<void> {
    if (!event.userId) return;
    const result = await db.query<StoredWebhookSubscription>(
      `SELECT id, user_id AS "userId", url, secret_encrypted AS "secretEncrypted",
              events, active, created_at AS "createdAt"
       FROM webhook_subscriptions
       WHERE user_id = $1 AND active = TRUE AND $2 = ANY(events)`,
      [event.userId, event.eventType as WebhookEventType],
    );
    const failures: string[] = [];
    for (const subscription of result.rows) {
      try {
        await assertSafeWebhookUrl(subscription.url);
        const secret = decryptWebhookSecret(subscription.secretEncrypted);
        const body = JSON.stringify({
          id: event.id,
          type: event.eventType,
          occurredAt: event.createdAt,
          data: event.payload,
        });
        const signature = crypto.createHmac('sha256', secret).update(body).digest('hex');
        const response = await fetch(subscription.url, {
          method: 'POST',
          redirect: 'manual',
          headers: {
            'Content-Type': 'application/json',
            'X-VetCare-Event': event.eventType,
            'X-VetCare-Delivery': `${event.id}:${subscription.id}`,
            'X-VetCare-Idempotency-Key': event.idempotencyKey,
            'X-VetCare-Signature': `v1=${signature}`,
          },
          body,
          signal: AbortSignal.timeout(10_000),
        });
        if (!response.ok || response.status >= 300) {
          throw new Error(`HTTP ${response.status}`);
        }
      } catch (error) {
        failures.push(`${subscription.id}: ${error instanceof Error ? error.message : 'erro'}`);
      }
    }
    if (failures.length > 0) throw new Error(`Falha em webhook(s): ${failures.join('; ')}`);
  }
}

export const outboxWorker = new OutboxWorker();
