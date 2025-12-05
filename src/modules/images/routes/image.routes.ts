import { Router } from 'express';
import imageController from '../controllers/image.controller';

const router = Router();

// All image routes
router.use('/', imageController);

export default router;