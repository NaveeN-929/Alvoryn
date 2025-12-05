import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { EventEntity } from '../../events/entities/event.entity';
import { UserEntity } from '../../users/entities/user.entity';
import { QuestionAnswer } from '../../questions/entities/question-answer.entity';
import { OrderItemEntity } from './order-item.entity';

export enum OrderStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
  EXPIRED = 'expired'
}

export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  FAILED = 'failed',
  REFUNDED = 'refunded',
  PARTIALLY_REFUNDED = 'partially_refunded'
}

export enum PaymentMethod {
  STRIPE = 'stripe',
  PAYPAL = 'paypal',
  OFFLINE = 'offline',
  FREE = 'free'
}

@Entity('orders')
export class OrderEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 255, unique: true })
  order_number!: string;

  @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.PENDING })
  status!: OrderStatus;

  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING })
  payment_status!: PaymentStatus;

  @Column({ type: 'enum', enum: PaymentMethod, nullable: true })
  payment_method?: PaymentMethod;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  total_before_additions!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  total_tax!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  total_fees!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  total_discount!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  total_gross!: number;

  @Column({ length: 255, nullable: true })
  currency?: string;

  // Customer information
  @Column({ length: 255 })
  first_name!: string;

  @Column({ length: 255 })
  last_name!: string;

  @Column({ length: 255 })
  email!: string;

  @Column({ length: 255, nullable: true })
  phone?: string;

  @Column({ length: 255, nullable: true })
  company?: string;

  @Column({ type: 'text', nullable: true })
  address_line_1?: string;

  @Column({ type: 'text', nullable: true })
  address_line_2?: string;

  @Column({ length: 255, nullable: true })
  city?: string;

  @Column({ length: 255, nullable: true })
  state?: string;

  @Column({ length: 255, nullable: true })
  country?: string;

  @Column({ length: 255, nullable: true })
  postal_code?: string;

  // Payment information
  @Column({ length: 255, nullable: true })
  payment_gateway_transaction_id?: string;

  @Column({ type: 'json', nullable: true })
  payment_gateway_response?: any;

  @Column({ type: 'timestamp', nullable: true })
  payment_date?: Date;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  refund_amount!: number;

  @Column({ type: 'timestamp', nullable: true })
  expires_at?: Date;

  @Column({ type: 'text', nullable: true })
  public_id?: string;

  @Column({ type: 'text', nullable: true })
  promo_code?: string;

  @Column({ nullable: true })
  event_id!: number;

  @Column({ nullable: true })
  user_id?: number;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @ManyToOne(() => EventEntity, { nullable: true })
  @JoinColumn({ name: 'event_id' })
  event?: EventEntity;

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  user?: UserEntity;

  @OneToMany(() => OrderItemEntity, orderItem => orderItem.order)
  items!: OrderItemEntity[];
  // items!: OrderItemEntity[];

  @OneToMany(() => QuestionAnswer, answer => answer.order)
  question_answers!: QuestionAnswer[];

  get full_name(): string {
    return `${this.first_name} ${this.last_name}`.trim();
  }

  get is_free(): boolean {
    return this.total_gross === 0;
  }

  get amount_outstanding(): number {
    if (this.payment_status === PaymentStatus.PAID) return 0;
    return this.total_gross - this.refund_amount;
  }
}

