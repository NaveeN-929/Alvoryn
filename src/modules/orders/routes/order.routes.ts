import { Router } from 'express';
import {
  listOrders,
  getOrder,
  getOrderPublic,
  createOrder,
  updateOrder,
  markOrderAsPaid,
  cancelOrder,
  refundOrder
} from '../controllers/order.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';

const router = Router();

// Public routes
router.get('/orders/public/:public_id', getOrderPublic);

// Protected routes
router.use(authMiddleware);

// Event-specific order routes
router.get('/events/:event_id/orders', listOrders);
router.post('/events/:event_id/orders', createOrder);
router.get('/events/:event_id/orders/:order_id', getOrder);
router.put('/events/:event_id/orders/:order_id', updateOrder);
router.post('/events/:event_id/orders/:order_id/mark-as-paid', markOrderAsPaid);
router.post('/events/:event_id/orders/:order_id/cancel', cancelOrder);
router.post('/events/:event_id/orders/:order_id/refund', refundOrder);

export const orderRoutes = router;
