import { Router } from 'express';
import { ClinicResourceController } from '../controllers/clinic-resource.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();
const controller = new ClinicResourceController();

router.use('/clinic-resources', authenticateToken);
router.get('/clinic-resources', controller.list);
router.post('/clinic-resources', controller.create);
router.get('/clinic-resources/:id', controller.getById);
router.put('/clinic-resources/:id', controller.update);
router.patch('/clinic-resources/:id', controller.update);
router.delete('/clinic-resources/:id', controller.delete);

export default router;
