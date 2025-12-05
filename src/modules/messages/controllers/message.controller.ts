import { Request, Response } from 'express';
import { MessageService } from '../services/message.service';
import { asyncHandler } from '../../../utils/async-handler';
import { HttpError } from '../../../utils/http-error';

const messageService = new MessageService();

export const createMessage = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const createdBy = (req as any).user?.id;

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Bad Request');
  }

  if (!createdBy) {
    throw new HttpError(400, 'Bad Request');
  }

  const message = await messageService.createMessage(eventId, createdBy, req.body);
  res.status(201).json({
    success: true,
    data: message
  });
});

export const getMessages = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const messages = await messageService.getMessages(eventId);
  res.json({
    success: true,
    data: messages
  });
});

export const getMessage = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const messageId = parseInt(req.params.message_id);

  if (!eventId || isNaN(eventId) || !messageId || isNaN(messageId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const message = await messageService.getMessage(messageId, eventId);
  if (!message) {
    throw new HttpError(400, 'Bad Request');
  }

  res.json({
    success: true,
    data: message
  });
});

export const updateMessage = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const messageId = parseInt(req.params.message_id);

  if (!eventId || isNaN(eventId) || !messageId || isNaN(messageId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const message = await messageService.updateMessage(messageId, eventId, req.body);
  if (!message) {
    throw new HttpError(400, 'Bad Request');
  }

  res.json({
    success: true,
    data: message
  });
});

export const deleteMessage = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const messageId = parseInt(req.params.message_id);

  if (!eventId || isNaN(eventId) || !messageId || isNaN(messageId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const deleted = await messageService.deleteMessage(messageId, eventId);
  if (!deleted) {
    throw new HttpError(400, 'Bad Request');
  }

  res.json({
    success: true,
    message: 'Message deleted successfully'
  });
});

export const sendMessage = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const messageId = parseInt(req.params.message_id);

  if (!eventId || isNaN(eventId) || !messageId || isNaN(messageId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const message = await messageService.sendMessage(messageId);
  if (!message) {
    throw new HttpError(400, 'Bad Request');
  }

  res.json({
    success: true,
    data: message,
    message: 'Message sent successfully'
  });
});

export const getMessageStats = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const stats = await messageService.getMessageStatistics(eventId);

  res.json({
    success: true,
    data: stats
  });
});

