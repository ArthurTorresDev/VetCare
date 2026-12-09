import { Router } from 'express';
import { AtendenteController } from '../controllers/atendente.controller.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.middleware.js';

const router = Router();
const controller = new AtendenteController();

router.use('/atendentes', authenticateToken, authorizeRoles('ADMIN'));

router.get('/atendentes', controller.list);
router.post('/atendentes', controller.create);
router.get('/atendentes/:id', controller.getById);
router.put('/atendentes/:id', controller.update);
router.patch('/atendentes/:id', controller.update);
router.delete('/atendentes/:id', controller.delete);

export default router;
