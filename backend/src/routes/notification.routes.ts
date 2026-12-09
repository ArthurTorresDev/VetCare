import { Router } from 'express';
import { NotificationController } from '../controllers/notification.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();
const controller = new NotificationController();

router.use('/notifications', authenticateToken);
router.get('/notifications', controller.list);

export default router;
