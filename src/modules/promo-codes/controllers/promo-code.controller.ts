import { Request, Response } from 'express';
import { PromoCodeService } from '../services/promo-code.service';
import { asyncHandler } from '../../../utils/async-handler';
import { HttpError } from '../../../utils/http-error';

const promoCodeService = new PromoCodeService();

export const createPromoCode = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const promoCode = await promoCodeService.createPromoCode(eventId, req.body);
  res.status(201).json({
    success: true,
    data: promoCode
  });
});

export const getPromoCodes = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const promoCodes = await promoCodeService.getPromoCodes(eventId);
  res.json({
    success: true,
    data: promoCodes
  });
});

export const getPromoCode = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const promoCodeId = parseInt(req.params.promo_code_id);

  if (!eventId || isNaN(eventId) || !promoCodeId || isNaN(promoCodeId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const promoCode = await promoCodeService.getPromoCode(promoCodeId, eventId);
  if (!promoCode) {
    throw new HttpError(400, 'Bad Request');
  }

  res.json({
    success: true,
    data: promoCode
  });
});

export const getPromoCodePublic = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const promoCode = req.params.promo_code;

  if (!eventId || isNaN(eventId) || !promoCode) {
    throw new HttpError(400, 'Bad Request');
  }

  const promoCodeEntity = await promoCodeService.getPromoCodeByCode(promoCode, eventId);
  if (!promoCodeEntity) {
    throw new HttpError(400, 'Bad Request');
  }

  // Only return basic info for public endpoint
  const publicData = {
    id: promoCodeEntity.id,
    code: promoCodeEntity.code,
    name: promoCodeEntity.name,
    description: promoCodeEntity.description,
    discount_type: promoCodeEntity.discount_type,
    discount_value: promoCodeEntity.discount_value,
    minimum_order_amount: promoCodeEntity.minimum_order_amount,
    maximum_discount_amount: promoCodeEntity.maximum_discount_amount,
    is_valid: promoCodeEntity.is_valid,
    valid_until: promoCodeEntity.valid_until
  };

  res.json({
    success: true,
    data: publicData
  });
});

export const validatePromoCode = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const promoCode = req.params.promo_code;
  const { order_amount, product_ids, is_first_order } = req.body;

  if (!eventId || isNaN(eventId) || !promoCode) {
    throw new HttpError(400, 'Bad Request');
  }

  if (typeof order_amount !== 'number' || order_amount < 0) {
    throw new HttpError(400, 'Bad Request');
  }

  const validation = await promoCodeService.validatePromoCode(
    promoCode,
    eventId,
    order_amount,
    product_ids,
    is_first_order
  );

  res.json({
    success: true,
    data: validation
  });
});

export const updatePromoCode = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const promoCodeId = parseInt(req.params.promo_code_id);

  if (!eventId || isNaN(eventId) || !promoCodeId || isNaN(promoCodeId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const promoCode = await promoCodeService.updatePromoCode(promoCodeId, eventId, req.body);
  if (!promoCode) {
    throw new HttpError(400, 'Bad Request');
  }

  res.json({
    success: true,
    data: promoCode
  });
});

export const deletePromoCode = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);
  const promoCodeId = parseInt(req.params.promo_code_id);

  if (!eventId || isNaN(eventId) || !promoCodeId || isNaN(promoCodeId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const deleted = await promoCodeService.deletePromoCode(promoCodeId, eventId);
  if (!deleted) {
    throw new HttpError(400, 'Bad Request');
  }

  res.json({
    success: true,
    message: 'Promo code deleted successfully'
  });
});

export const getPromoCodeStats = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const stats = await promoCodeService.getPromoCodeStatistics(eventId);

  res.json({
    success: true,
    data: stats
  });
});

export const getPublicPromoCodes = asyncHandler(async (req: Request, res: Response) => {
  const eventId = parseInt(req.params.event_id);

  if (!eventId || isNaN(eventId)) {
    throw new HttpError(400, 'Bad Request');
  }

  const promoCodes = await promoCodeService.getActivePublicPromoCodes(eventId);

  res.json({
    success: true,
    data: promoCodes
  });
});

