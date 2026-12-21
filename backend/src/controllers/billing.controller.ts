import type { NextFunction, Response } from 'express';
import type { Request } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { BillingError, mercadoPagoService } from '../services/mercadopago.service.js';
import { subscriptionService } from '../services/subscription.service.js';

export class BillingController {
  public getPricing = (_req: Request, res: Response): void => {
    res.json({
      provider: 'MERCADO_PAGO',
      configured: mercadoPagoService.isConfigured(),
      currency: 'BRL',
      plans: mercadoPagoService.getPricingCatalog(),
    });
  };

  public createCheckout = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Autenticação necessária.', code: 'AUTH_REQUIRED' });
        return;
      }

      const plan = String(req.body?.plan || '').trim().toUpperCase();
      const checkout = await mercadoPagoService.createCheckoutPreference({
        userId: req.user.id,
        userEmail: req.user.email,
        plan,
      });

      res.status(201).json(checkout);
    } catch (error) {
      if (error instanceof BillingError) {
        res.status(error.statusCode).json({ error: error.message, code: error.code });
        return;
      }
      next(error);
    }
  };

  public listTransactions = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Autenticação necessária.', code: 'AUTH_REQUIRED' });
        return;
      }

      const snapshot = await subscriptionService.getSnapshot(req.user.id);
      const transactions = await mercadoPagoService.listTransactions(snapshot.clinicId);
      res.json({ clinicId: snapshot.clinicId, transactions });
    } catch (error) {
      next(error);
    }
  };

  public handleMercadoPagoWebhook = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const topic = String(req.body?.type || req.body?.action || req.query?.topic || req.query?.type || '');
      const dataIdRaw = req.body?.data?.id ?? req.query?.['data.id'] ?? req.query?.id ?? '';
      const dataId = dataIdRaw ? String(dataIdRaw) : undefined;
      const requestId = req.header('x-request-id') || undefined;
      const signatureHeader = req.header('x-signature') || undefined;

      const result = await mercadoPagoService.processWebhookNotification({
        topic,
        dataId,
        requestId,
        signatureHeader,
      });

      res.status(200).json({ received: true, ...result });
    } catch (error) {
      if (error instanceof BillingError) {
        res.status(error.statusCode).json({ error: error.message, code: error.code });
        return;
      }
      next(error);
    }
  };
}

export const billingController = new BillingController();
