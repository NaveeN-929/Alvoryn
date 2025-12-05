import { Router } from 'express';
import webhookController from '../controllers/webhook.controller';

const router = Router();

// All webhook routes
router.use('/', webhookController);

export default router;