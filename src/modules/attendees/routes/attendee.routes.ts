import { Router } from 'express';
import {
  listAttendees,
  getAttendee,
  getAttendeePublic,
  createAttendee,
  updateAttendee,
  checkInAttendee,
  undoCheckIn,
  getAttendeeStats,
  exportAttendees,
  resendTicket
} from '../controllers/attendee.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';

const router = Router();

// Public routes
router.get('/attendees/public/:public_id', getAttendeePublic);

// Protected routes
router.use(authMiddleware);

// Event-specific attendee routes
router.get('/events/:event_id/attendees', listAttendees);
router.post('/events/:event_id/attendees', createAttendee);
router.get('/events/:event_id/attendees/stats', getAttendeeStats);
router.post('/events/:event_id/attendees/export', exportAttendees);
router.get('/events/:event_id/attendees/:attendee_id', getAttendee);
router.put('/events/:event_id/attendees/:attendee_id', updateAttendee);
router.post('/events/:event_id/attendees/:attendee_id/check-in', checkInAttendee);
router.post('/events/:event_id/attendees/:attendee_id/undo-check-in', undoCheckIn);
router.post('/events/:event_id/attendees/:attendee_id/resend-ticket', resendTicket);

export const attendeeRoutes = router;
