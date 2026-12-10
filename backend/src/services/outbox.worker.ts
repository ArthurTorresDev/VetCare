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

export class OutboxWorker {
  private timer: NodeJS.Timeout | null = null;
  private running = false;
  private lastPruneAt = 0;

  public start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => { void this.drain(); }, 1_000);
    this.timer.unref();
    void this.drain();
  }

  public stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  public async drain(): Promise<void> {
    if (this.running || !db.isAvailable()) return;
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
      for (const event of claimed.rows) await this.process(event);
    } catch (error) {
      if ((error as { code?: string })?.code === '42P01') {
        console.warn(
          '[OutboxWorker] Tabelas de outbox/rate-limit não encontradas (PostgreSQL 42P01). Aplique as migrações em backend/migrations/ (001 a 004) e reinicie a API. Worker pausado nesta instância.',
        );
        this.stop();
        return;
      }
      console.error('[OutboxWorker] Falha ao buscar eventos pendentes.', error);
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
    const payload = event.payload as {
      appointmentId?: string; type?: string; kind?: string; to?: string;
      recipientEmail?: string; recipientName: string; subject: string; body: string;
    };
    const recipient = payload.to || payload.recipientEmail;
    if (!recipient) throw new Error('Evento de e-mail sem destinatário.');
    let status: 'SENT' | 'QUEUED' = 'QUEUED';
    if (env.emailDeliveryUrl && env.emailDeliveryToken) {
      const providerUrl = new URL(env.emailDeliveryUrl);
      if (env.isProduction && providerUrl.protocol !== 'https:') throw new Error('O provedor de e-mail deve usar HTTPS.');
      const response = await fetch(providerUrl, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8_000),
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.emailDeliveryToken}`,
          'Idempotency-Key': event.idempotencyKey,
        },
        body: JSON.stringify({
          to: recipient, recipientName: payload.recipientName, subject: payload.subject,
          text: payload.body, idempotencyKey: event.idempotencyKey,
        }),
      });
      if (!response.ok) throw new Error(`Provedor de e-mail respondeu HTTP ${response.status}.`);
      status = 'SENT';
    } else if (payload.kind === 'contact_verification') {
      throw new Error('Provedor de e-mail ausente; não é possível entregar o código de confirmação.');
    }

    if (!payload.appointmentId) return;
    await db.query(
      `INSERT INTO email_notifications (
         id, appointment_id, type, recipient_email, recipient_name, subject, body, status, sent_at, idempotency_key
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CASE WHEN $8 = 'SENT' THEN NOW() ELSE NULL END, $9)
       ON CONFLICT (idempotency_key) WHERE idempotency_key IS NOT NULL DO NOTHING`,
      [crypto.randomUUID(), payload.appointmentId, payload.type || 'ALTERACAO', recipient,
        payload.recipientName, payload.subject, payload.body, status, event.idempotencyKey],
    );
  }

  private async deliverWebhooks(event: ClaimedOutboxEvent): Promise<void> {
    if (!event.userId) return;
    const subscriptions = await db.query<StoredWebhookSubscription>(
      `SELECT id, user_id AS "userId", url, secret_encrypted AS "secretEncrypted",
              event_types AS "eventTypes", is_active AS "isActive", created_at AS "createdAt"
       FROM webhook_subscriptions
       WHERE user_id = $1 AND is_active = TRUE AND event_types ? $2`,
      [event.userId, event.eventType as WebhookEventType],
    );
    for (const subscription of subscriptions.rows) await this.deliverWebhook(event, subscription);
  }

  private async deliverWebhook(event: ClaimedOutboxEvent, subscription: StoredWebhookSubscription): Promise<void> {
    await assertSafeWebhookUrl(subscription.url);
    const deliveryKey = `${event.id}:${subscription.id}`;
    const body = JSON.stringify({
      id: event.id,
      type: event.eventType,
      occurredAt: event.createdAt,
      data: event.payload,
    });
    const secret = decryptWebhookSecret(subscription.secretEncrypted);
    const signature = crypto.createHmac('sha256', secret).update(body).digest('hex');
    const response = await fetch(subscription.url, {
      method: 'POST',
      redirect: 'manual',
      signal: AbortSignal.timeout(5_000),
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'VetCare-Webhooks/1.0',
        'X-VetCare-Event': event.eventType,
        'X-VetCare-Delivery': deliveryKey,
        'X-VetCare-Idempotency-Key': event.idempotencyKey,
        'X-VetCare-Signature': `v1=${signature}`,
      },
      body,
    });
    if (!response.ok) throw new Error(`Webhook respondeu HTTP ${response.status}.`);
  }
}

export const outboxWorker = new OutboxWorker();
