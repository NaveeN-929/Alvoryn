import { Router } from 'express';
import {
  listEvents,
  getEvent,
  getEventBySlug,
  createEvent,
  updateEvent,
  updateEventStatus,
  duplicateEvent,
  deleteEvent,
  getEventStats
} from '../controllers/event.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';

const router = Router();

// Public routes
router.get('/public/:slug', getEventBySlug);

// Protected routes - require authentication
router.use(authMiddleware);

router.get('/', listEvents);
router.post('/', createEvent);
router.get('/:event_id', getEvent);
router.put('/:event_id', updateEvent);
router.put('/:event_id/status', updateEventStatus);
router.post('/:event_id/duplicate', duplicateEvent);
router.delete('/:event_id', deleteEvent);
router.get('/:event_id/stats', getEventStats);

export const eventRoutes = router;
