import crypto from 'node:crypto';
import type { IDbTransaction } from '../database/db.js';

export interface OutboxEventInput {
  eventType: string;
  aggregateType: string;
  aggregateId: string;
  userId?: string;
  idempotencyKey: string;
  payload: Record<string, unknown>;
}

export async function enqueueOutboxEvent(transaction: IDbTransaction, event: OutboxEventInput): Promise<void> {
  await transaction.query(
    `INSERT INTO outbox_events (event_type, aggregate_type, aggregate_id, user_id, idempotency_key, payload)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb)
     ON CONFLICT (idempotency_key) DO NOTHING`,
    [event.eventType, event.aggregateType, event.aggregateId, event.userId || null,
      event.idempotencyKey, JSON.stringify(event.payload)],
  );
}

export function createIdempotencyKey(...parts: (string | number)[]): string {
  const raw = parts.join(':');
  return raw.length <= 200 ? raw : crypto.createHash('sha256').update(raw).digest('hex');
}
