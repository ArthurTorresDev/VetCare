import { Router } from 'express';
import { clinicController } from '../controllers/clinic.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const clinicRoutes = Router();
clinicRoutes.get('/clinics', authenticateToken, clinicController.listMine);
clinicRoutes.post('/clinics', authenticateToken, clinicController.create);
clinicRoutes.patch('/clinics/:id/public-profile', authenticateToken, clinicController.updatePublicProfile);
export default clinicRoutes;
