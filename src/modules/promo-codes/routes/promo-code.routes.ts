import { Router } from 'express';
import {
  createPromoCode,
  getPromoCodes,
  getPromoCode,
  getPromoCodePublic,
  validatePromoCode,
  updatePromoCode,
  deletePromoCode,
  getPromoCodeStats,
  getPublicPromoCodes
} from '../controllers/promo-code.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';

const router = Router();

// Public routes
router.get('/public/events/:event_id/promo-codes', getPublicPromoCodes);
router.get('/public/events/:event_id/promo-codes/:promo_code', getPromoCodePublic);
router.post('/public/events/:event_id/promo-codes/:promo_code/validate', validatePromoCode);

// Protected routes - require authentication
router.use(authMiddleware);

// Promo Codes CRUD
router.post('/events/:event_id/promo-codes', createPromoCode);
router.get('/events/:event_id/promo-codes', getPromoCodes);
router.get('/events/:event_id/promo-codes/:promo_code_id', getPromoCode);
router.put('/events/:event_id/promo-codes/:promo_code_id', updatePromoCode);
router.delete('/events/:event_id/promo-codes/:promo_code_id', deletePromoCode);

// Promo Code operations
router.get('/events/:event_id/promo-codes/stats', getPromoCodeStats);

export const promoCodeRoutes = router;
