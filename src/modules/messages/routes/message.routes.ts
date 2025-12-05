import { Router } from 'express';
import {
  createMessage,
  getMessages,
  getMessage,
  updateMessage,
  deleteMessage,
  sendMessage,
  getMessageStats
} from '../controllers/message.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';

const router = Router();

// Protected routes - require authentication
router.use(authMiddleware);

// Messages CRUD
router.post('/events/:event_id/messages', createMessage);
router.get('/events/:event_id/messages', getMessages);
router.get('/events/:event_id/messages/:message_id', getMessage);
router.put('/events/:event_id/messages/:message_id', updateMessage);
router.delete('/events/:event_id/messages/:message_id', deleteMessage);

// Message operations
router.post('/events/:event_id/messages/:message_id/send', sendMessage);
router.get('/events/:event_id/messages/stats', getMessageStats);

export const messageRoutes = router;
