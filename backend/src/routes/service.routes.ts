import { Router } from 'express';
import { ServiceController } from '../controllers/service.controller.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.middleware.js';

const router = Router();
const controller = new ServiceController();

router.use('/services', authenticateToken);

router.get('/services', controller.list);
// A tela do catálogo já está disponível para usuários autenticados; permita que
// eles cadastrem serviços próprios, que ficam vinculados ao userId no repositório.
router.post('/services', controller.create);
router.get('/services/:id', controller.getById);
router.put('/services/:id', authorizeRoles('ADMIN', 'VET', 'RECEPTIONIST'), controller.update);
router.patch('/services/:id', authorizeRoles('ADMIN', 'VET', 'RECEPTIONIST'), controller.update);
router.delete('/services/:id', authorizeRoles('ADMIN', 'RECEPTIONIST'), controller.delete);

export default router;
