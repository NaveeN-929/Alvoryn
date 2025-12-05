import { Request, Response } from 'express';
import { OrderService } from '../services/order.service';
import { OrderStatus, PaymentStatus, PaymentMethod } from '../entities/order.entity';
import { asyncHandler } from '../../../utils/async-handler';
import { AuthenticatedRequest } from '../../../middlewares/auth.middleware';

const orderService = new OrderService();

export const listOrders = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { event_id } = req.params;
  const { status, payment_status } = req.query;

  const orders = await orderService.list({
    eventId: event_id ? parseInt(event_id) : undefined,
    status: status as OrderStatus,
    paymentStatus: payment_status as PaymentStatus
  });

  res.json({
    status: 'success',
    data: {
      orders
    }
  });
});

export const getOrder = asyncHandler(async (req: Request, res: Response) => {
  const { order_id } = req.params;
  const order = await orderService.findById(parseInt(order_id));

  if (!order) {
    return res.status(404).json({
      status: 'error',
      message: 'Order not found'
    });
  }

  res.json({
    status: 'success',
    data: {
      order
    }
  });
});

export const getOrderPublic = asyncHandler(async (req: Request, res: Response) => {
  const { public_id } = req.params;
  const order = await orderService.findByPublicId(public_id);

  if (!order) {
    return res.status(404).json({
      status: 'error',
      message: 'Order not found'
    });
  }

  res.json({
    status: 'success',
    data: {
      order
    }
  });
});

export const createOrder = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { event_id } = req.params;
  const orderData = {
    ...req.body,
    event_id: parseInt(event_id),
    user_id: req.user?.id
  };

  const order = await orderService.create(orderData);

  res.status(201).json({
    status: 'success',
    data: {
      order
    }
  });
});

export const updateOrder = asyncHandler(async (req: Request, res: Response) => {
  const { order_id } = req.params;
  const order = await orderService.update(parseInt(order_id), req.body);

  res.json({
    status: 'success',
    data: {
      order
    }
  });
});

export const markOrderAsPaid = asyncHandler(async (req: Request, res: Response) => {
  const { order_id } = req.params;
  const { payment_method, transaction_id } = req.body;

  const order = await orderService.markAsPaid(
    parseInt(order_id),
    payment_method as PaymentMethod,
    transaction_id
  );

  res.json({
    status: 'success',
    data: {
      order
    }
  });
});

export const cancelOrder = asyncHandler(async (req: Request, res: Response) => {
  const { order_id } = req.params;
  const order = await orderService.cancel(parseInt(order_id));

  res.json({
    status: 'success',
    data: {
      order
    }
  });
});

export const refundOrder = asyncHandler(async (req: Request, res: Response) => {
  const { order_id } = req.params;
  const { amount } = req.body;

  const order = await orderService.refund(parseInt(order_id), amount);

  res.json({
    status: 'success',
    data: {
      order
    }
  });
});

