import crypto from 'node:crypto';
import { AuditLogEntry } from '@vetcare/shared';
import { InMemoryStore } from '../models/in-memory.store.js';
import { db } from '../database/db.js';

export class AuditRepository {
  private store: InMemoryStore;

  constructor(store: InMemoryStore = InMemoryStore.getInstance()) {
    this.store = store;
  }

  async findAll(limit = 200): Promise<AuditLogEntry[]> {
    if (db.isAvailable()) {
      const res = await db.query<any>(
        `SELECT id, user_id AS "userId", timestamp, action, target_id AS "targetId",
                target_type AS "targetType", actor_user AS "user", details
         FROM audit_logs
         ORDER BY timestamp DESC
         LIMIT $1`,
        [limit],
      );
      return res.rows.map((r) => ({
        id: String(r.id),
        userId: r.userId ? String(r.userId) : undefined,
        timestamp: new Date(r.timestamp).toISOString(),
        action: r.action,
        targetId: String(r.targetId),
        targetType: r.targetType,
        user: r.user,
        details: r.details,
      }));
    }
    return this.store.auditLogs;
  }

  log(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): AuditLogEntry {
    const record: AuditLogEntry = {
      id: `log_${crypto.randomUUID().slice(0, 12)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    };
    this.store.auditLogs.unshift(record);

    if (db.isAvailable()) {
      db.query(
        `INSERT INTO audit_logs (id, user_id, timestamp, action, target_id, target_type, actor_user, details)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          record.id,
          record.userId || null,
          record.timestamp,
          record.action,
          record.targetId,
          record.targetType,
          record.user,
          record.details,
        ],
      ).catch((err) => {
        console.error('[AuditRepository.log DB Error]:', err);
      });
    }

    return record;
  }
}
