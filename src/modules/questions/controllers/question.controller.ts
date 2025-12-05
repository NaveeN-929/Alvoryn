import { Request, Response } from 'express';
import { QuestionService } from '../services/question.service';
import { asyncHandler } from '../../../utils/async-handler';
import { HttpError } from '../../../utils/http-error';

const questionService = new QuestionService();

export const createQuestion = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid request');
  }

  const question = await questionService.createQuestion(eventId, req.body);
  res.status(201).json({
    success: true,
    data: question
  });
});

export const getQuestions = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const includeInactive = req.query.include_inactive === 'true';

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid request');
  }

  const questions = await questionService.getQuestions(eventId, includeInactive);
  res.json({
    success: true,
    data: questions
  });
});

export const getQuestionsPublic = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid request');
  }

  // Only get active questions for public endpoint
  const questions = await questionService.getQuestions(eventId, false);
  res.json({
    success: true,
    data: questions
  });
});

export const getQuestion = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const questionId = parseInt(req.params.question_id);

  if (!eventId || isNaN(eventId) || !questionId || isNaN(questionId)) {
    throw new HttpError(400, 'Invalid request');
  }

  const question = await questionService.getQuestion(questionId, eventId);
  if (!question) {
    throw new HttpError(400, 'Invalid request');
  }

  res.json({
    success: true,
    data: question
  });
});

export const updateQuestion = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const questionId = parseInt(req.params.question_id);

  if (!eventId || isNaN(eventId) || !questionId || isNaN(questionId)) {
    throw new HttpError(400, 'Invalid request');
  }

  const question = await questionService.updateQuestion(questionId, eventId, req.body);
  if (!question) {
    throw new HttpError(400, 'Invalid request');
  }

  res.json({
    success: true,
    data: question
  });
});

export const deleteQuestion = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const questionId = parseInt(req.params.question_id);

  if (!eventId || isNaN(eventId) || !questionId || isNaN(questionId)) {
    throw new HttpError(400, 'Invalid request');
  }

  const deleted = await questionService.deleteQuestion(questionId, eventId);
  if (!deleted) {
    throw new HttpError(400, 'Invalid request');
  }

  res.json({
    success: true,
    message: 'Question deleted successfully'
  });
});

export const sortQuestions = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const { question_ids } = req.body;

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid request');
  }

  if (!Array.isArray(question_ids)) {
    throw new HttpError(400, 'Invalid request');
  }

  await questionService.sortQuestions(eventId, question_ids);

  res.json({
    success: true,
    message: 'Questions sorted successfully'
  });
});

export const updateQuestionAnswer = asyncHandler(async (req: Request, res: Response) => {
  const answerId = parseInt(req.params.answer_id);

  if (!answerId || isNaN(answerId)) {
    throw new HttpError(400, 'Invalid request');
  }

  const answer = await questionService.updateAnswer(answerId, req.body);
  if (!answer) {
    throw new HttpError(400, 'Invalid request');
  }

  res.json({
    success: true,
    data: answer
  });
});

export const exportQuestionAnswers = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid request');
  }

  const answers = await questionService.getAnswersByEvent(eventId);

  // For now, return JSON. Later can be enhanced to export as CSV/Excel
  res.json({
    success: true,
    data: answers
  });
});

export const getQuestionStats = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Invalid request');
  }

  const stats = await questionService.getQuestionStatistics(eventId);

  res.json({
    success: true,
    data: stats
  });
});


