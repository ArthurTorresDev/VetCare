import { Router } from 'express';
import { authenticateToken, authorizeRoles } from '../middleware/auth.middleware.js';
import { webhookRateLimiter } from '../middleware/rate-limiter.middleware.js';
import { billingController } from '../controllers/billing.controller.js';

const router = Router();

// Catálogo público de preços mensais em BRL
router.get('/billing/plans', billingController.getPricing);

// Webhook oficial do Mercado Pago (protegido por rate limit + assinatura HMAC-SHA256 x-signature)
router.post(
  '/billing/webhooks/mercadopago',
  webhookRateLimiter.middleware,
  billingController.handleMercadoPagoWebhook,
);

// Rotas autenticadas de cobrança (apenas ADMIN da clínica)
router.post(
  '/billing/checkout',
  authenticateToken,
  authorizeRoles('ADMIN'),
  billingController.createCheckout,
);
router.get(
  '/billing/transactions',
  authenticateToken,
  authorizeRoles('ADMIN'),
  billingController.listTransactions,
);

export default router;
