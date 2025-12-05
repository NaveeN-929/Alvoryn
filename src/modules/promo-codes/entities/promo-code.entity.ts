import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { EventEntity } from '../../events/entities/event.entity';

export enum DiscountType {
  PERCENTAGE = 'percentage',
  FIXED_AMOUNT = 'fixed_amount'
}

export enum PromoCodeType {
  PUBLIC = 'public',
  SECRET = 'secret'
}

@Entity('promo_codes')
export class PromoCode {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255, unique: true })
  code!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({
    type: 'enum',
    enum: DiscountType,
    default: DiscountType.PERCENTAGE
  })
  discount_type!: DiscountType;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  discount_value!: number;

  @Column({
    type: 'enum',
    enum: PromoCodeType,
    default: PromoCodeType.SECRET
  })
  type!: PromoCodeType;

  @Column({ type: 'int', nullable: true })
  usage_limit?: number;

  @Column({ type: 'int', default: 0 })
  usage_count!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  minimum_order_amount?: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  maximum_discount_amount?: number;

  @Column({ type: 'timestamp', nullable: true })
  valid_from?: Date;

  @Column({ type: 'timestamp', nullable: true })
  valid_until?: Date;

  @Column({ type: 'boolean', default: true })
  is_active!: boolean;

  @Column({ type: 'json', nullable: true })
  applicable_product_ids?: number[];

  @Column({ type: 'boolean', default: false })
  is_first_order_only!: boolean;

  // Relations
  @Column()
  event_id!: number;

  @ManyToOne(() => EventEntity, event => event.promo_codes, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'event_id' })
  event!: EventEntity;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  // Computed properties
  get is_expired(): boolean {
    if (!this.valid_until) return false;
    return new Date() > this.valid_until;
  }

  get is_usage_limit_reached(): boolean {
    if (!this.usage_limit) return false;
    return this.usage_count >= this.usage_limit;
  }

  get is_valid(): boolean {
    if (!this.is_active) return false;
    if (this.is_expired) return false;
    if (this.is_usage_limit_reached) return false;
    
    if (this.valid_from && new Date() < this.valid_from) return false;
    
    return true;
  }

  calculateDiscount(orderAmount: number): number {
    if (!this.is_valid) return 0;
    
    if (this.minimum_order_amount && orderAmount < this.minimum_order_amount) {
      return 0;
    }

    let discount = 0;
    
    if (this.discount_type === DiscountType.PERCENTAGE) {
      discount = (orderAmount * this.discount_value) / 100;
    } else {
      discount = this.discount_value;
    }

    if (this.maximum_discount_amount && discount > this.maximum_discount_amount) {
      discount = this.maximum_discount_amount;
    }

    return Math.min(discount, orderAmount);
  }
}

