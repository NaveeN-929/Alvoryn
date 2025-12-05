import { Router } from 'express';
import { CheckInController } from '../controllers/check-in.controller';

const router = Router();
const checkInController = new CheckInController();

// Check-in List Routes
router.post('/events/:eventId/check-in-lists', checkInController.createCheckInList);
router.get('/events/:eventId/check-in-lists', checkInController.getCheckInLists);
router.get('/events/:eventId/check-in-lists/:id', checkInController.getCheckInList);
router.put('/events/:eventId/check-in-lists/:id', checkInController.updateCheckInList);
router.delete('/events/:eventId/check-in-lists/:id', checkInController.deleteCheckInList);

// Check-in Operations
router.post('/check-ins', checkInController.checkInAttendee);
router.get('/check-in-lists/:checkInListId/check-ins', checkInController.getCheckIns);
router.delete('/check-ins/:id', checkInController.undoCheckIn);

// Stats
router.get('/events/:eventId/check-in-stats', checkInController.getEventCheckInStats);

export { router as checkInRoutes };