import { Router } from 'express';
import { AuditController } from '../controllers/audit.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();
const controller = new AuditController();

router.use('/audit-logs', authenticateToken);

router.get('/audit-logs', controller.list);

export default router;
