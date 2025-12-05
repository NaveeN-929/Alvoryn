import { Router } from 'express';
import reportController from '../controllers/report.controller';

const router = Router();

// All report routes
router.use('/', reportController);

export default router;