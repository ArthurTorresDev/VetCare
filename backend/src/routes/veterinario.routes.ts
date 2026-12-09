import { Router } from 'express';
import { VeterinarioController } from '../controllers/veterinario.controller.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.middleware.js';

const router = Router();
const controller = new VeterinarioController();

router.use('/veterinarios', authenticateToken);

router.get('/veterinarios', controller.list);
router.post('/veterinarios', authorizeRoles('ADMIN'), controller.create);
router.get('/veterinarios/:id', controller.getById);
router.put('/veterinarios/:id', authorizeRoles('ADMIN'), controller.update);
router.patch('/veterinarios/:id', authorizeRoles('ADMIN'), controller.update);
router.delete('/veterinarios/:id', authorizeRoles('ADMIN'), controller.delete);

export default router;
