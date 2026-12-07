import { Router } from 'express';
import { ServiceController } from '../controllers/service.controller.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.middleware.js';

const router = Router();
const controller = new ServiceController();

router.use(authenticateToken);

router.get('/services', controller.list);
router.post('/services', authorizeRoles('ADMIN', 'RECEPTIONIST'), controller.create);
router.get('/services/:id', controller.getById);
router.put('/services/:id', authorizeRoles('ADMIN', 'RECEPTIONIST'), controller.update);
router.patch('/services/:id', authorizeRoles('ADMIN', 'RECEPTIONIST'), controller.update);
router.delete('/services/:id', authorizeRoles('ADMIN'), controller.delete);

export default router;
