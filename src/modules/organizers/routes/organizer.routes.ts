import { Router } from 'express';
import {
  listOrganizers,
  getOrganizer,
  getOrganizerBySlug,
  createOrganizer,
  updateOrganizer,
  updateOrganizerStatus,
  deleteOrganizer,
  getOrganizerStats
} from '../controllers/organizer.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';

const router = Router();

// Public routes
router.get('/public/:slug', getOrganizerBySlug);

// Protected routes - require authentication
router.use(authMiddleware);

router.get('/', listOrganizers);
router.post('/', createOrganizer);
router.get('/:organizer_id', getOrganizer);
router.put('/:organizer_id', updateOrganizer);
router.put('/:organizer_id/status', updateOrganizerStatus);
router.delete('/:organizer_id', deleteOrganizer);
router.get('/:organizer_id/stats', getOrganizerStats);

export const organizerRoutes = router;
