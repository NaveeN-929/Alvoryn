import { Router } from 'express';
import {
  listProductCategories,
  getProductCategory,
  createProductCategory,
  updateProductCategory,
  deleteProductCategory
} from '../controllers/product-category.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// Event-specific product category routes
router.get('/events/:event_id/product-categories', listProductCategories);
router.post('/events/:event_id/product-categories', createProductCategory);
router.get('/events/:event_id/product-categories/:category_id', getProductCategory);
router.put('/events/:event_id/product-categories/:category_id', updateProductCategory);
router.delete('/events/:event_id/product-categories/:category_id', deleteProductCategory);

export const productCategoryRoutes = router;
