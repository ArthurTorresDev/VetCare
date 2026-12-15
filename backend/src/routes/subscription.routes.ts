import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { subscriptionController } from '../controllers/subscription.controller.js';

const router = Router();

router.use('/subscription', authenticateToken);
router.get('/subscription', subscriptionController.getCurrent);
router.patch('/subscription/plan', subscriptionController.changePlan);
router.patch('/subscription/reminders', subscriptionController.updateReminders);
router.patch('/subscription/early-access', subscriptionController.toggleEarlyAccess);
router.get('/subscription/feedback', subscriptionController.listFeedback);
router.post('/subscription/feedback', subscriptionController.submitFeedback);

export default router;
