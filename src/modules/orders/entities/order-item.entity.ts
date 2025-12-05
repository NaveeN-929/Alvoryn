import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { OrderEntity } from './order.entity';
import { ProductEntity } from '../../products/entities/product.entity';

@Entity('order_items')
export class OrderItemEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'integer' })
  quantity!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  price_before_discount!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  total_before_additions!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  total_tax!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  total_fees!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  total_discount!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  total_gross!: number;

  @Column({ length: 255, nullable: true })
  product_title?: string;

  @Column({ type: 'text', nullable: true })
  product_description?: string;

  @Column()
  order_id!: number;

  @Column()
  product_id!: number;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @ManyToOne(() => OrderEntity)
  @JoinColumn({ name: 'order_id' })
  order!: OrderEntity;

  @ManyToOne(() => ProductEntity)
  @JoinColumn({ name: 'product_id' })
  product!: ProductEntity;
}

