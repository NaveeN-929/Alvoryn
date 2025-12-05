import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { EventEntity } from '../../events/entities/event.entity';

export enum CommissionType {
  PERCENTAGE = 'percentage',
  FIXED_AMOUNT = 'fixed_amount'
}

@Entity('affiliates')
export class Affiliate {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 255 })
  email!: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  code!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({
    type: 'enum',
    enum: CommissionType,
    default: CommissionType.PERCENTAGE
  })
  commission_type!: CommissionType;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  commission_rate!: number;

  @Column({ type: 'boolean', default: true })
  is_active!: boolean;

  @Column({ type: 'int', default: 0 })
  total_clicks!: number;

  @Column({ type: 'int', default: 0 })
  total_sales!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  total_revenue!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  total_commission!: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  phone?: string;

  @Column({ type: 'text', nullable: true })
  address?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  website?: string;

  @Column({ type: 'json', nullable: true })
  payment_details?: {
    bank_account?: string;
    paypal_email?: string;
    [key: string]: any;
  };

  // Relations
  @Column()
  event_id!: number;

  @ManyToOne(() => EventEntity, event => event.affiliates, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'event_id' })
  event!: EventEntity;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  // Computed properties
  get conversion_rate(): number {
    if (this.total_clicks === 0) return 0;
    return (this.total_sales / this.total_clicks) * 100;
  }

  get average_order_value(): number {
    if (this.total_sales === 0) return 0;
    return this.total_revenue / this.total_sales;
  }

  get commission_earned(): number {
    if (this.commission_type === CommissionType.PERCENTAGE) {
      return (this.total_revenue * this.commission_rate) / 100;
    }
    return this.total_sales * this.commission_rate;
  }
}

