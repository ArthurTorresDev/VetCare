import { Router } from 'express';
import { webhookController } from '../controllers/webhook.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { webhookRateLimiter } from '../middleware/rate-limiter.middleware.js';

const routes = Router();
routes.use('/webhooks', authenticateToken);
routes.get('/webhooks', webhookController.list);
routes.post('/webhooks', webhookRateLimiter.middleware, webhookController.create);
routes.delete('/webhooks/:id', webhookController.delete);
export default routes;
