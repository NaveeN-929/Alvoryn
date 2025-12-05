import type { Request, Response, NextFunction } from 'express';
import { HttpError } from '../utils/http-error';
import { logger } from '../config/logger';

// Centralized error handler to keep responses consistent
export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
  if (err instanceof HttpError) {
    logger.warn({ err }, 'Handled HTTP error');
    res.status(err.status).json({ message: err.message, details: err.details ?? null });
    return;
  }

  logger.error({ err }, 'Unexpected error');
  res.status(500).json({ message: 'Internal server error' });
};

