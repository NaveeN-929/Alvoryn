import { Router } from 'express';
import {
  listProducts,
  getPublicProducts,
  getProduct,
  createProduct,
  updateProduct,
  sortProducts,
  deleteProduct
} from '../controllers/product.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';

const router = Router();

// Public routes
router.get('/events/:event_id/products/public', getPublicProducts);

// Protected routes
router.use(authMiddleware);

// Event-specific product routes
router.get('/events/:event_id/products', listProducts);
router.post('/events/:event_id/products', createProduct);
router.post('/events/:event_id/products/sort', sortProducts);
router.get('/events/:event_id/products/:product_id', getProduct);
router.put('/events/:event_id/products/:product_id', updateProduct);
router.delete('/events/:event_id/products/:product_id', deleteProduct);

export const productRoutes = router;
