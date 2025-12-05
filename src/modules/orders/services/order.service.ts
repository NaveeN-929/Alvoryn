import { Repository } from 'typeorm';
import { z } from 'zod';
import { OrderEntity, OrderStatus, PaymentStatus, PaymentMethod } from '../entities/order.entity';
import { OrderItemEntity } from '../entities/order-item.entity';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { HttpError } from '../../../utils/http-error';
import { ProductService } from '../../products/services/product.service';

const createOrderSchema = z.object({
  first_name: z.string().min(1).max(255),
  last_name: z.string().min(1).max(255),
  email: z.string().email().max(255),
  phone: z.string().max(255).optional(),
  company: z.string().max(255).optional(),
  address_line_1: z.string().optional(),
  address_line_2: z.string().optional(),
  city: z.string().max(255).optional(),
  state: z.string().max(255).optional(),
  country: z.string().max(255).optional(),
  postal_code: z.string().max(255).optional(),
  promo_code: z.string().optional(),
  event_id: z.number(),
  user_id: z.number().optional(),
  items: z.array(z.object({
    product_id: z.number(),
    quantity: z.number().int().positive()
  })).min(1)
});

const updateOrderSchema = z.object({
  first_name: z.string().min(1).max(255).optional(),
  last_name: z.string().min(1).max(255).optional(),
  email: z.string().email().max(255).optional(),
  phone: z.string().max(255).optional(),
  company: z.string().max(255).optional(),
  address_line_1: z.string().optional(),
  address_line_2: z.string().optional(),
  city: z.string().max(255).optional(),
  state: z.string().max(255).optional(),
  country: z.string().max(255).optional(),
  postal_code: z.string().max(255).optional(),
  status: z.nativeEnum(OrderStatus).optional(),
  payment_status: z.nativeEnum(PaymentStatus).optional()
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;

export class OrderService {
  private readonly orderRepository: Repository<OrderEntity>;
  private readonly orderItemRepository: Repository<OrderItemEntity>;
  private readonly productService: ProductService;

  constructor() {
    this.orderRepository = postgresDataSource.getRepository(OrderEntity);
    this.orderItemRepository = postgresDataSource.getRepository(OrderItemEntity);
    this.productService = new ProductService();
  }

  async findById(id: number): Promise<OrderEntity | null> {
    return this.orderRepository.findOne({
      where: { id },
      relations: ['event', 'user']
    });
  }

  async findByOrderNumber(orderNumber: string): Promise<OrderEntity | null> {
    return this.orderRepository.findOne({
      where: { order_number: orderNumber },
      relations: ['event', 'user']
    });
  }

  async findByPublicId(publicId: string): Promise<OrderEntity | null> {
    return this.orderRepository.findOne({
      where: { public_id: publicId },
      relations: ['event', 'user']
    });
  }

  async list(filters: {
    eventId?: number;
    userId?: number;
    status?: OrderStatus;
    paymentStatus?: PaymentStatus;
  } = {}): Promise<OrderEntity[]> {
    const where: any = {};

    if (filters.eventId) {
      where.event_id = filters.eventId;
    }

    if (filters.userId) {
      where.user_id = filters.userId;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.paymentStatus) {
      where.payment_status = filters.paymentStatus;
    }

    return this.orderRepository.find({
      where,
      relations: ['event', 'user'],
      order: { created_at: 'DESC' }
    });
  }

  async create(payload: CreateOrderInput): Promise<OrderEntity> {
    const data = createOrderSchema.parse(payload);

    const queryRunner = this.orderRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const orderNumber = this.generateOrderNumber();
      const publicId = this.generatePublicId();

      let totalBeforeAdditions = 0;
      const orderItems: any[] = [];

      for (const item of data.items) {
        const product = await this.productService.findById(item.product_id);
        if (!product) {
          throw new HttpError(404, `Product with ID ${item.product_id} not found`);
        }

        if (!product.is_available || product.is_sold_out) {
          throw new HttpError(400, `Product "${product.title}" is not available`);
        }

        if (product.quantity_available &&
          product.quantity_remaining < item.quantity) {
          throw new HttpError(400, `Not enough quantity available for "${product.title}"`);
        }

        const itemTotal = product.current_price * item.quantity;
        totalBeforeAdditions += itemTotal;

        orderItems.push({
          product_id: item.product_id,
          quantity: item.quantity,
          price: product.current_price,
          price_before_discount: product.current_price,
          total_before_additions: itemTotal,
          total_tax: 0,
          total_fees: 0,
          total_discount: 0,
          total_gross: itemTotal,
          product_title: product.title,
          product_description: product.description
        });
      }

      const order = queryRunner.manager.create(OrderEntity, {
        ...data,
        order_number: orderNumber,
        public_id: publicId,
        status: OrderStatus.PENDING,
        payment_status: PaymentStatus.PENDING,
        total_before_additions: totalBeforeAdditions,
        total_tax: 0,
        total_fees: 0,
        total_discount: 0,
        total_gross: totalBeforeAdditions,
        currency: 'USD',
        expires_at: new Date(Date.now() + 15 * 60 * 1000)
      });

      const savedOrder = await queryRunner.manager.save(OrderEntity, order);

      for (const itemData of orderItems) {
        const orderItem = queryRunner.manager.create(OrderItemEntity, {
          ...itemData,
          order_id: savedOrder.id
        });
        await queryRunner.manager.save(OrderItemEntity, orderItem);
      }

      await queryRunner.commitTransaction();
      return savedOrder;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async update(id: number, payload: UpdateOrderInput): Promise<OrderEntity> {
    const data = updateOrderSchema.parse(payload);

    const order = await this.findById(id);
    if (!order) {
      throw new HttpError(404, 'Order not found');
    }

    Object.assign(order, data);
    return this.orderRepository.save(order);
  }

  async markAsPaid(id: number, paymentMethod: PaymentMethod, transactionId?: string): Promise<OrderEntity> {
    const order = await this.findById(id);
    if (!order) {
      throw new HttpError(404, 'Order not found');
    }

    order.payment_status = PaymentStatus.PAID;
    order.payment_method = paymentMethod;
    order.payment_date = new Date();
    order.status = OrderStatus.COMPLETED;

    if (transactionId) {
      order.payment_gateway_transaction_id = transactionId;
    }

    return this.orderRepository.save(order);
  }

  async cancel(id: number): Promise<OrderEntity> {
    const order = await this.findById(id);
    if (!order) {
      throw new HttpError(404, 'Order not found');
    }

    order.status = OrderStatus.CANCELLED;
    return this.orderRepository.save(order);
  }

  async refund(id: number, amount?: number): Promise<OrderEntity> {
    const order = await this.findById(id);
    if (!order) {
      throw new HttpError(404, 'Order not found');
    }

    const refundAmount = amount || order.total_gross;

    order.refund_amount = refundAmount;

    if (refundAmount >= order.total_gross) {
      order.payment_status = PaymentStatus.REFUNDED;
      order.status = OrderStatus.REFUNDED;
    } else {
      order.payment_status = PaymentStatus.PARTIALLY_REFUNDED;
    }

    return this.orderRepository.save(order);
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.orderRepository.delete(id);
    return result.affected !== 0;
  }

  private generateOrderNumber(): string {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `ORD-${timestamp.slice(-6)}${random}`;
  }

  private generatePublicId(): string {
    return Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15);
  }
}

