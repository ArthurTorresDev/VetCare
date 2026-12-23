import { Router } from 'express';
import { leadController } from '../controllers/lead.controller.js';
import { leadRateLimiter } from '../middleware/rate-limiter.middleware.js';

const leadRoutes = Router();

/**
 * @route   POST /public/leads
 * @desc    Recebe solicitação pública de demonstração da plataforma
 * @access  Público (com Rate Limiting)
 */
leadRoutes.post('/public/leads', leadRateLimiter.middleware, leadController.createDemoRequest);

export default leadRoutes;
