import crypto from 'node:crypto';
import { EmailNotification, NotificationType } from '@vetcare/shared';
import { InMemoryStore } from '../models/in-memory.store.js';
import { db } from '../database/db.js';

export class NotificationRepository {
  private store: InMemoryStore;

  constructor(store: InMemoryStore = InMemoryStore.getInstance()) {
    this.store = store;
  }

  async findAll(limit = 200): Promise<EmailNotification[]> {
    if (db.isAvailable()) {
      const res = await db.query<any>(
        `SELECT id, appointment_id AS "appointmentId", type,
                recipient_email AS "recipientEmail", recipient_name AS "recipientName",
                subject, body, status, sent_at AS "createdAt"
         FROM email_notifications
         ORDER BY sent_at DESC
         LIMIT $1`,
        [limit],
      );
      return res.rows.map((r) => ({
        ...r,
        createdAt: new Date(r.createdAt).toISOString(),
      }));
    }
    return this.store.emailNotifications;
  }

  async findByAppointmentId(appointmentId: string): Promise<EmailNotification[]> {
    if (db.isAvailable()) {
      const res = await db.query<any>(
        `SELECT id, appointment_id AS "appointmentId", type,
                recipient_email AS "recipientEmail", recipient_name AS "recipientName",
                subject, body, status, sent_at AS "createdAt"
         FROM email_notifications
         WHERE appointment_id = $1
         ORDER BY sent_at DESC`,
        [appointmentId],
      );
      return res.rows.map((r) => ({
        ...r,
        createdAt: new Date(r.createdAt).toISOString(),
      }));
    }
    return this.store.emailNotifications.filter((n) => n.appointmentId === appointmentId);
  }

  record(data: {
    appointmentId: string;
    type: NotificationType;
    recipientEmail: string;
    recipientName: string;
    subject: string;
    body: string;
    status?: 'SENT' | 'QUEUED' | 'FAILED';
  }): EmailNotification {
    const notification: EmailNotification = {
      id: `notif_${crypto.randomUUID().slice(0, 12)}`,
      appointmentId: data.appointmentId,
      type: data.type,
      recipientEmail: data.recipientEmail,
      recipientName: data.recipientName,
      subject: data.subject,
      body: data.body,
      status: data.status || 'SENT',
      createdAt: new Date().toISOString(),
    };
    this.store.emailNotifications.unshift(notification);

    if (db.isAvailable()) {
      db.query(
        `INSERT INTO email_notifications (
           id, appointment_id, type, recipient_email, recipient_name, subject, body, status, sent_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          notification.id,
          notification.appointmentId,
          notification.type,
          notification.recipientEmail,
          notification.recipientName,
          notification.subject,
          notification.body,
          notification.status,
          notification.createdAt,
        ],
      ).catch((err) => {
        console.error('[NotificationRepository.record DB Error]:', err);
      });
    }

    return notification;
  }
}
