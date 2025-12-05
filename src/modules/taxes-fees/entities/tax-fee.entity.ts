import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { EventEntity } from '../../events/entities/event.entity';

export enum TaxType {
  PERCENTAGE = 'percentage',
  FIXED = 'fixed'
}

export enum FeeType {
  PERCENTAGE = 'percentage',
  FIXED = 'fixed',
  PER_TICKET = 'per_ticket'
}

export enum TaxFeeStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive'
}

@Entity('taxes')
export class Tax {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'enum', enum: TaxType })
  type!: TaxType;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  rate!: number;

  @Column({ type: 'boolean', default: true })
  is_inclusive!: boolean;

  @Column({ type: 'enum', enum: TaxFeeStatus, default: TaxFeeStatus.ACTIVE })
  status!: TaxFeeStatus;

  @Column({ type: 'int', default: 0 })
  sort_order!: number;

  // Foreign Keys
  @Column({ type: 'int' })
  event_id!: number;

  // Relationships
  @ManyToOne(() => EventEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'event_id' })
  event!: EventEntity;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}

@Entity('fees')
export class Fee {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'enum', enum: FeeType })
  type!: FeeType;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount!: number;

  @Column({ type: 'boolean', default: false })
  is_optional!: boolean;

  @Column({ type: 'boolean', default: true })
  is_refundable!: boolean;

  @Column({ type: 'enum', enum: TaxFeeStatus, default: TaxFeeStatus.ACTIVE })
  status!: TaxFeeStatus;

  @Column({ type: 'int', default: 0 })
  sort_order!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  minimum_order_value?: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  maximum_fee_amount?: number;

  // Foreign Keys
  @Column({ type: 'int' })
  event_id!: number;

  // Relationships
  @ManyToOne(() => EventEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'event_id' })
  event!: EventEntity;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}