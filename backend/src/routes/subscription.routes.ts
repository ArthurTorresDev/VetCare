import { Router } from 'express';
import { authenticateToken, authorizeDevelopers, authorizeRoles } from '../middleware/auth.middleware.js';
import { subscriptionController } from '../controllers/subscription.controller.js';

const router = Router();

router.use('/subscription', authenticateToken);
router.get('/subscription', subscriptionController.getCurrent);
router.patch('/subscription/plan', authorizeDevelopers, subscriptionController.changePlan);
router.patch('/subscription/reminders', authorizeRoles('ADMIN'), subscriptionController.updateReminders);
router.patch('/subscription/early-access', authorizeRoles('ADMIN'), subscriptionController.toggleEarlyAccess);
router.get('/subscription/feedback', subscriptionController.listFeedback);
router.post('/subscription/feedback', subscriptionController.submitFeedback);

export default router;
