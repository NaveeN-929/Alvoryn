import { Request, Response } from 'express';
import { OrganizerService } from '../services/organizer.service';
import { OrganizerStatus } from '../entities/organizer.entity';
import { asyncHandler } from '../../../utils/async-handler';
import { AuthenticatedRequest } from '../../../middlewares/auth.middleware';

const organizerService = new OrganizerService();

export const listOrganizers = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const organizers = await organizerService.list(req.user?.account_id);

  // Return format expected by frontend
  res.json({
    data: organizers
  });
});

export const getOrganizer = asyncHandler(async (req: Request, res: Response) => {
  const { organizer_id } = req.params;
  const organizer = await organizerService.findById(parseInt(organizer_id));

  if (!organizer) {
    return res.status(404).json({
      status: 'error',
      message: 'Organizer not found'
    });
  }

  res.json({
    status: 'success',
    data: {
      organizer
    }
  });
});

export const getOrganizerBySlug = asyncHandler(async (req: Request, res: Response) => {
  const { slug } = req.params;
  const organizer = await organizerService.findBySlug(slug);

  if (!organizer) {
    return res.status(404).json({
      status: 'error',
      message: 'Organizer not found'
    });
  }

  res.json({
    status: 'success',
    data: {
      organizer
    }
  });
});

export const createOrganizer = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  // If user doesn't have an account, we'll create the organizer without account_id for now
  // In a real app, you'd want to create an account first
  const organizerData = {
    ...req.body,
    account_id: req.user!.account_id || null,
    created_by: req.user!.id
  };

  const organizer = await organizerService.create(organizerData);

  res.status(201).json({
    data: organizer
  });
});

export const updateOrganizer = asyncHandler(async (req: Request, res: Response) => {
  const { organizer_id } = req.params;
  const organizer = await organizerService.update(parseInt(organizer_id), req.body);

  res.json({
    status: 'success',
    data: {
      organizer
    }
  });
});

export const updateOrganizerStatus = asyncHandler(async (req: Request, res: Response) => {
  const { organizer_id } = req.params;
  const { status } = req.body;

  if (!Object.values(OrganizerStatus).includes(status)) {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid status'
    });
  }

  const organizer = await organizerService.updateStatus(parseInt(organizer_id), status);

  res.json({
    status: 'success',
    data: {
      organizer
    }
  });
});

export const deleteOrganizer = asyncHandler(async (req: Request, res: Response) => {
  const { organizer_id } = req.params;
  const success = await organizerService.delete(parseInt(organizer_id));

  if (!success) {
    return res.status(404).json({
      status: 'error',
      message: 'Organizer not found'
    });
  }

  res.json({
    status: 'success',
    message: 'Organizer deleted successfully'
  });
});

export const getOrganizerStats = asyncHandler(async (req: Request, res: Response) => {
  const { organizer_id } = req.params;
  const stats = await organizerService.getStats(parseInt(organizer_id));

  res.json({
    status: 'success',
    data: {
      stats
    }
  });
});

