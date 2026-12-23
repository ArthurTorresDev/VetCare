import { Request, Response, NextFunction } from 'express';
import { authConfig } from '../config/auth.config.js';
import crypto from 'node:crypto';
import { db } from '../database/db.js';

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

export class RateLimiter {
  private records: Map<string, RateLimitRecord> = new Map();
  private windowMs: number;
  private maxRequests: number;
  private scope: string;

  constructor(
    windowMs = authConfig.rateLimit.windowMs,
    maxRequests = authConfig.rateLimit.maxRequests,
    scope = 'auth',
  ) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
    this.scope = scope;
  }

  public reset(): void {
    this.records.clear();
  }

  public middleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown-ip';
    const now = Date.now();
    let record = this.records.get(clientIp);
    let count: number;
    let resetAt: number;

    if (db.isAvailable()) {
      try {
        const windowStartMs = Math.floor(now / this.windowMs) * this.windowMs;
        const windowStart = new Date(windowStartMs);
        const expiresAt = new Date(windowStartMs + this.windowMs);
        const rateKey = crypto.createHash('sha256').update(`${this.scope}:${clientIp}`).digest('hex');
        const result = await db.query<{ hitCount: number }>(
          `INSERT INTO api_rate_limits (rate_key, window_start, hit_count, expires_at)
           VALUES ($1, $2, 1, $3)
           ON CONFLICT (rate_key) DO UPDATE SET
             hit_count = CASE WHEN api_rate_limits.window_start = EXCLUDED.window_start
                              THEN api_rate_limits.hit_count + 1 ELSE 1 END,
             window_start = EXCLUDED.window_start,
             expires_at = EXCLUDED.expires_at
           RETURNING hit_count AS "hitCount"`,
          [rateKey, windowStart.toISOString(), expiresAt.toISOString()],
        );
        count = result.rows[0].hitCount;
        resetAt = expiresAt.getTime();
      } catch (error) {
        console.error(`[RateLimiter:${this.scope}] Banco indisponível; usando limite local.`, error);
        ({ count, resetAt } = this.hitLocalBucket(clientIp, now, record));
      }
    } else {
      ({ count, resetAt } = this.hitLocalBucket(clientIp, now, record));
    }

    const remaining = Math.max(0, this.maxRequests - count);
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
    res.setHeader('X-RateLimit-Limit', this.maxRequests);
    res.setHeader('X-RateLimit-Remaining', remaining);
    res.setHeader('X-RateLimit-Reset', Math.ceil(resetAt / 1000));

    if (count > this.maxRequests) {
      res.setHeader('Retry-After', retryAfterSeconds);
      res.status(429).json({
        error: 'Muitas solicitações. Tente novamente mais tarde.',
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfterSeconds,
      });
      return;
    }
    next();
  };

  private hitLocalBucket(clientIp: string, now: number, current?: RateLimitRecord): RateLimitRecord {
    let record = current;
    if (!record || record.resetAt <= now) {
      record = {
        count: 1,
        resetAt: now + this.windowMs,
      };
      this.records.set(clientIp, record);
    } else {
      record.count += 1;
    }
    return record;
  }
}

export const authRateLimiter = new RateLimiter();
export const appointmentRateLimiter = new RateLimiter(60_000, 60, 'appointments');
export const webhookRateLimiter = new RateLimiter(60_000, 20, 'webhooks');
export const leadRateLimiter = new RateLimiter(15 * 60_000, 5, 'public_leads');
