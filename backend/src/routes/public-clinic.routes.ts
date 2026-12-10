import { Router } from 'express';
import { publicClinicController } from '../controllers/public-clinic.controller.js';

const routes = Router();
routes.get('/public/clinics/sitemap', publicClinicController.sitemap);
routes.get('/public/clinics', publicClinicController.list);
routes.get('/public/clinics/:state/:city/:slug', publicClinicController.getByRoute);
export default routes;
