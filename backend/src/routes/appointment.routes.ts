import { Router } from 'express';
import { AppointmentController } from '../controllers/appointment.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { appointmentRateLimiter } from '../middleware/rate-limiter.middleware.js';

const router = Router();
const controller = new AppointmentController();

router.use('/appointments', authenticateToken);

router.get('/appointments/stats/kpi', controller.getKPIStats);
router.get('/appointments/export/xml', controller.exportXml);
router.get('/appointments/export/csv', controller.exportCsv);
router.get('/appointments/export/xlsx', controller.exportXlsx);
router.get('/appointments/check-conflict', controller.checkConflict);
router.get('/appointments/triage', controller.getTriage);
router.get('/appointments', controller.list);
router.post('/appointments', appointmentRateLimiter.middleware, controller.create);
router.get('/appointments/:id', controller.getById);
router.put('/appointments/:id', controller.update);
router.patch('/appointments/:id', controller.update);
router.patch('/appointments/:id/status', controller.updateStatus);
router.delete('/appointments/:id', controller.delete);

export default router;
