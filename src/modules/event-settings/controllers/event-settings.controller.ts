import { Request, Response } from 'express';
import { EventSettingsService } from '../services/event-settings.service';
import { asyncHandler } from '../../../utils/async-handler';
import { HttpError } from '../../../utils/http-error';

const eventSettingsService = new EventSettingsService();

export const getEventSettings = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Bad Request');
  }

  let settings = await eventSettingsService.getEventSettings(eventId);

  if (!settings) {
    // Create default settings if they don't exist
    const defaultSettings = await eventSettingsService.getDefaultSettings();
    settings = await eventSettingsService.createEventSettings(eventId, defaultSettings);
  }

  res.json({
    success: true,
    data: settings
  });
});

export const updateEventSettings = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Bad Request');
  }

  // Validate settings data
  const validation = await eventSettingsService.validateSettings(req.body);
  if (!validation.valid) {
    throw new HttpError(400, `Validation failed: ${validation.errors?.join(', ') || 'Unknown validation error'}`);
  }

  const settings = await eventSettingsService.updateEventSettings(eventId, req.body);

  res.json({
    success: true,
    data: settings
  });
});

export const partialUpdateEventSettings = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Bad Request');
  }

  // Validate settings data
  const validation = await eventSettingsService.validateSettings(req.body);
  if (!validation.valid) {
    throw new HttpError(400, `Validation failed: ${validation.errors?.join(', ') || 'Unknown validation error'}`);
  }

  const settings = await eventSettingsService.partialUpdateEventSettings(eventId, req.body);

  res.json({
    success: true,
    data: settings
  });
});

export const resetEventSettings = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const settings = await eventSettingsService.resetToDefaults(eventId);

  res.json({
    success: true,
    data: settings,
    message: 'Event settings reset to defaults'
  });
});

export const getDefaultSettings = asyncHandler(async (req: Request, res: Response) => {
  const defaultSettings = await eventSettingsService.getDefaultSettings();

  res.json({
    success: true,
    data: defaultSettings
  });
});

