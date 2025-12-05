import { Router } from 'express';
import {
  createQuestion,
  getQuestions,
  getQuestionsPublic,
  getQuestion,
  updateQuestion,
  deleteQuestion,
  sortQuestions,
  updateQuestionAnswer,
  exportQuestionAnswers,
  getQuestionStats
} from '../controllers/question.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';

const router = Router();

// Public routes
router.get('/public/events/:event_id/questions', getQuestionsPublic);

// Protected routes - require authentication
router.use(authMiddleware);

// Questions CRUD
router.post('/events/:event_id/questions', createQuestion);
router.get('/events/:event_id/questions', getQuestions);
router.get('/events/:event_id/questions/:question_id', getQuestion);
router.put('/events/:event_id/questions/:question_id', updateQuestion);
router.delete('/events/:event_id/questions/:question_id', deleteQuestion);

// Question operations
router.post('/events/:event_id/questions/sort', sortQuestions);
router.get('/events/:event_id/questions/stats', getQuestionStats);

// Answer management
router.put('/events/:event_id/questions/:question_id/answers/:answer_id', updateQuestionAnswer);

// Export functionality
router.get('/events/:event_id/questions/answers/export', exportQuestionAnswers);
router.post('/events/:event_id/questions/answers/export', exportQuestionAnswers);

export const questionRoutes = router;
