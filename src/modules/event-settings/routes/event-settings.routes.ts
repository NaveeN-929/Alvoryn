import { Router } from 'express';
import {
  getEventSettings,
  updateEventSettings,
  partialUpdateEventSettings,
  resetEventSettings,
  getDefaultSettings
} from '../controllers/event-settings.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';

const router = Router();

// Protected routes - require authentication
router.use(authMiddleware);

// Event Settings CRUD
router.get('/events/:event_id/settings', getEventSettings);
router.put('/events/:event_id/settings', updateEventSettings);
router.patch('/events/:event_id/settings', partialUpdateEventSettings);

// Event Settings operations
router.post('/events/:event_id/settings/reset', resetEventSettings);
router.get('/event-settings/defaults', getDefaultSettings);

export const eventSettingsRoutes = router;
