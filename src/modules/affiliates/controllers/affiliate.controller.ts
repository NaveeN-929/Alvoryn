import { Request, Response } from 'express';
import { AffiliateService } from '../services/affiliate.service';
import { asyncHandler } from '../../../utils/async-handler';
import { HttpError } from '../../../utils/http-error';

const affiliateService = new AffiliateService();

export const createAffiliate = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const affiliate = await affiliateService.createAffiliate(eventId, req.body);
  res.status(201).json({
    success: true,
    data: affiliate
  });
});

export const getAffiliates = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const affiliates = await affiliateService.getAffiliates(eventId);
  res.json({
    success: true,
    data: affiliates
  });
});

export const getAffiliate = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const affiliateId = parseInt(req.params.affiliate_id);

  if (!eventId || isNaN(eventId) || !affiliateId || isNaN(affiliateId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const affiliate = await affiliateService.getAffiliate(affiliateId, eventId);
  if (!affiliate) {
    throw new HttpError(400, 'Bad Request');
  }

  res.json({
    success: true,
    data: affiliate
  });
});

export const updateAffiliate = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const affiliateId = parseInt(req.params.affiliate_id);

  if (!eventId || isNaN(eventId) || !affiliateId || isNaN(affiliateId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const affiliate = await affiliateService.updateAffiliate(affiliateId, eventId, req.body);
  if (!affiliate) {
    throw new HttpError(400, 'Bad Request');
  }

  res.json({
    success: true,
    data: affiliate
  });
});

export const deleteAffiliate = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const affiliateId = parseInt(req.params.affiliate_id);

  if (!eventId || isNaN(eventId) || !affiliateId || isNaN(affiliateId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const deleted = await affiliateService.deleteAffiliate(affiliateId, eventId);
  if (!deleted) {
    throw new HttpError(400, 'Bad Request');
  }

  res.json({
    success: true,
    message: 'Affiliate deleted successfully'
  });
});

export const trackAffiliateClick = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const { code } = req.params;

  if (!eventId || isNaN(eventId) || !code) {
    throw new HttpError(400, 'Bad Request');
  }

  await affiliateService.trackClick(code, eventId);

  res.json({
    success: true,
    message: 'Click tracked successfully'
  });
});

export const getAffiliateStats = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const stats = await affiliateService.getAffiliateStatistics(eventId);

  res.json({
    success: true,
    data: stats
  });
});

export const exportAffiliates = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const affiliates = await affiliateService.exportAffiliates(eventId);

  res.json({
    success: true,
    data: affiliates
  });
});

