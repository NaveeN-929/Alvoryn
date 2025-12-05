import { Router } from 'express';
import {
  createAffiliate,
  getAffiliates,
  getAffiliate,
  updateAffiliate,
  deleteAffiliate,
  trackAffiliateClick,
  getAffiliateStats,
  exportAffiliates
} from '../controllers/affiliate.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';

const router = Router();

// Public routes for tracking
router.post('/public/events/:event_id/affiliates/:code/track', trackAffiliateClick);

// Protected routes - require authentication
router.use(authMiddleware);

// Affiliates CRUD
router.post('/events/:event_id/affiliates', createAffiliate);
router.get('/events/:event_id/affiliates', getAffiliates);
router.get('/events/:event_id/affiliates/:affiliate_id', getAffiliate);
router.put('/events/:event_id/affiliates/:affiliate_id', updateAffiliate);
router.delete('/events/:event_id/affiliates/:affiliate_id', deleteAffiliate);

// Affiliate operations
router.get('/events/:event_id/affiliates/stats', getAffiliateStats);
router.post('/events/:event_id/affiliates/export', exportAffiliates);

export const affiliateRoutes = router;
