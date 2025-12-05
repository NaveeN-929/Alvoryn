import { Request, Response } from 'express';
import { EventService } from '../services/event.service';
import { EventStatus } from '../entities/event.entity';
import { asyncHandler } from '../../../utils/async-handler';
import { AuthenticatedRequest } from '../../../middlewares/auth.middleware';

const eventService = new EventService();

export const listEvents = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizer_id, status, upcoming, page = 1, per_page = 15 } = req.query;

  const events = await eventService.list({
    accountId: req.user?.account_id,
    organizerId: organizer_id ? parseInt(organizer_id as string) : undefined,
    status: status as EventStatus,
    upcoming: upcoming === 'true'
  });

  // Return format expected by frontend (matching Laravel pagination structure)
  res.json({
    data: events,
    meta: {
      current_page: parseInt(page as string),
      per_page: parseInt(per_page as string),
      total: events.length,
      last_page: Math.ceil(events.length / parseInt(per_page as string))
    }
  });
});

export const getEvent = asyncHandler(async (req: Request, res: Response) => {
  const { event_id } = req.params;
  const event = await eventService.findById(parseInt(event_id));

  if (!event) {
    return res.status(404).json({
      status: 'error',
      message: 'Event not found'
    });
  }

  res.json({
    status: 'success',
    data: {
      event
    }
  });
});

export const getEventBySlug = asyncHandler(async (req: Request, res: Response) => {
  const { slug } = req.params;
  const event = await eventService.findBySlug(slug);

  if (!event || !event.is_public) {
    return res.status(404).json({
      status: 'error',
      message: 'Event not found'
    });
  }

  res.json({
    status: 'success',
    data: {
      event
    }
  });
});

export const createEvent = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const eventData = {
    ...req.body,
    account_id: req.user!.account_id || null,
    created_by: req.user!.id
  };

  const event = await eventService.create(eventData);

  res.status(201).json({
    data: event
  });
});

export const updateEvent = asyncHandler(async (req: Request, res: Response) => {
  const { event_id } = req.params;
  const event = await eventService.update(parseInt(event_id), req.body);

  res.json({
    status: 'success',
    data: {
      event
    }
  });
});

export const updateEventStatus = asyncHandler(async (req: Request, res: Response) => {
  const { event_id } = req.params;
  const { status } = req.body;

  if (!Object.values(EventStatus).includes(status)) {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid status'
    });
  }

  const event = await eventService.updateStatus(parseInt(event_id), status);

  res.json({
    status: 'success',
    data: {
      event
    }
  });
});

export const duplicateEvent = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { event_id } = req.params;
  const event = await eventService.duplicate(parseInt(event_id), req.user!.id);

  res.status(201).json({
    status: 'success',
    data: {
      event
    }
  });
});

export const deleteEvent = asyncHandler(async (req: Request, res: Response) => {
  const { event_id } = req.params;
  const success = await eventService.delete(parseInt(event_id));

  if (!success) {
    return res.status(404).json({
      status: 'error',
      message: 'Event not found'
    });
  }

  res.json({
    status: 'success',
    message: 'Event deleted successfully'
  });
});

export const getEventStats = asyncHandler(async (req: Request, res: Response) => {
  const { event_id } = req.params;
  const stats = await eventService.getStats(parseInt(event_id));

  res.json({
    status: 'success',
    data: stats
  });
});

