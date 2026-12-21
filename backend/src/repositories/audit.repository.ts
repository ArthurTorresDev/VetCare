import crypto from 'node:crypto';
import { AuditLogEntry } from '@vetcare/shared';
import { InMemoryStore } from '../models/in-memory.store.js';
import { db } from '../database/db.js';

export interface AuditQueryOptions {
  limit?: number;
  user?: {
    id: string;
    email: string;
    name?: string;
    role: string;
  };
}

export class AuditRepository {
  private store: InMemoryStore;

  constructor(store: InMemoryStore = InMemoryStore.getInstance()) {
    this.store = store;
  }

  async findAll(optionsOrLimit: number | AuditQueryOptions = 500): Promise<AuditLogEntry[]> {
    const limit = typeof optionsOrLimit === 'number' ? optionsOrLimit : optionsOrLimit.limit ?? 500;
    const user = typeof optionsOrLimit === 'number' ? undefined : optionsOrLimit.user;
    const isAdmin = user?.role === 'ADMIN';

    if (db.isAvailable()) {
      const params: unknown[] = [];
      let whereClause = '';
      if (user && !isAdmin) {
        params.push(user.id, user.email, user.name || null);
        whereClause = `WHERE user_id = $1 OR LOWER(actor_user) = LOWER($2) OR ($3::text IS NOT NULL AND LOWER(actor_user) = LOWER($3))`;
      }
      params.push(limit);

      const res = await db.query<any>(
        `SELECT id, user_id AS "userId", timestamp, action, target_id AS "targetId",
                target_type AS "targetType", actor_user AS "user", details
         FROM audit_logs
         ${whereClause}
         ORDER BY timestamp DESC
         LIMIT $${params.length}`,
        params,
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

    if (user && !isAdmin) {
      const emailLower = user.email.toLowerCase();
      const nameLower = user.name?.toLowerCase();
      return this.store.auditLogs
        .filter(
          (log) =>
            log.userId === user.id ||
            log.user.toLowerCase() === emailLower ||
            (nameLower ? log.user.toLowerCase() === nameLower : false),
        )
        .slice(0, limit);
    }

    return this.store.auditLogs.slice(0, limit);
  }

  log(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): AuditLogEntry {
    const record: AuditLogEntry = {
      id: `log_${crypto.randomUUID().slice(0, 12)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    };
    this.store.auditLogs.unshift(record);
    if (this.store.auditLogs.length > 2000) {
      this.store.auditLogs.length = 2000;
    }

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
