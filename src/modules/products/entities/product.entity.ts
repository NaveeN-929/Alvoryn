import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { EventEntity } from '../../events/entities/event.entity';
import { ProductCategoryEntity } from '../../product-categories/entities/product-category.entity';
import { CapacityAssignment } from '../../capacity-assignments/entities/capacity-assignment.entity';

export enum ProductType {
  TICKET = 'ticket',
  MERCHANDISE = 'merchandise',
  ADDON = 'addon'
}

export enum ProductVisibility {
  PUBLIC = 'public',
  HIDDEN = 'hidden',
  ADMIN_ONLY = 'admin_only'
}

@Entity('products')
export class ProductEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 255 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'enum', enum: ProductType, default: ProductType.TICKET })
  type!: ProductType;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  price!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  sale_start_price?: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  sale_end_price?: number;

  @Column({ type: 'timestamp', nullable: true })
  sale_start_date?: Date;

  @Column({ type: 'timestamp', nullable: true })
  sale_end_date?: Date;

  @Column({ type: 'integer', nullable: true })
  max_per_order?: number;

  @Column({ type: 'integer', nullable: true })
  min_per_order?: number;

  @Column({ type: 'integer', nullable: true })
  quantity_available?: number;

  @Column({ type: 'integer', default: 0 })
  quantity_sold!: number;

  @Column({ type: 'boolean', default: true })
  is_available!: boolean;

  @Column({ type: 'boolean', default: false })
  is_hidden!: boolean;

  @Column({ type: 'boolean', default: false })
  is_donation!: boolean;

  @Column({ type: 'boolean', default: false })
  hide_quantity_sold!: boolean;

  @Column({ type: 'boolean', default: false })
  show_quantity_remaining!: boolean;

  @Column({ type: 'timestamp', nullable: true })
  sale_start_date_time?: Date;

  @Column({ type: 'timestamp', nullable: true })
  sale_end_date_time?: Date;

  @Column({ type: 'text', nullable: true })
  description_short?: string;

  @Column({ type: 'enum', enum: ProductVisibility, default: ProductVisibility.PUBLIC })
  visibility!: ProductVisibility;

  @Column({ type: 'integer', default: 0 })
  sort_order!: number;

  @Column({ nullable: true })
  product_category_id?: number;

  @Column()
  event_id!: number;

  @Column({ nullable: true })
  capacity_assignment_id?: number;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @ManyToOne(() => EventEntity)
  @JoinColumn({ name: 'event_id' })
  event!: EventEntity;

  @ManyToOne(() => ProductCategoryEntity, { nullable: true })
  @JoinColumn({ name: 'product_category_id' })
  category?: ProductCategoryEntity;

  @ManyToOne(() => CapacityAssignment, { nullable: true })
  @JoinColumn({ name: 'capacity_assignment_id' })
  capacityAssignment?: CapacityAssignment;

  get quantity_remaining(): number {
    if (!this.quantity_available) return 0;
    return Math.max(0, this.quantity_available - this.quantity_sold);
  }

  get is_sold_out(): boolean {
    if (!this.quantity_available) return false;
    return this.quantity_sold >= this.quantity_available;
  }

  get current_price(): number {
    const now = new Date();

    if (this.sale_start_date && this.sale_end_date &&
      now >= this.sale_start_date && now <= this.sale_end_date) {
      return this.sale_end_price || this.price;
    }

    return this.price;
  }
}

