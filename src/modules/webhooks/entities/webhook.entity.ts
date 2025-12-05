import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { EventEntity } from '../../events/entities/event.entity';

export enum WebhookEvent {
  ORDER_CREATED = 'order.created',
  ORDER_UPDATED = 'order.updated',
  ORDER_COMPLETED = 'order.completed',
  ORDER_CANCELLED = 'order.cancelled',
  ORDER_REFUNDED = 'order.refunded',
  ATTENDEE_CREATED = 'attendee.created',
  ATTENDEE_UPDATED = 'attendee.updated',
  ATTENDEE_CHECKED_IN = 'attendee.checked_in',
  EVENT_PUBLISHED = 'event.published',
  EVENT_CANCELLED = 'event.cancelled'
}

@Entity('webhooks')
export class Webhook {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'text' })
  url!: string;

  @Column({ type: 'json' })
  events!: WebhookEvent[];

  @Column({ type: 'boolean', default: true })
  is_active!: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  secret?: string;

  @Column({ type: 'int', default: 3 })
  max_retry_attempts!: number;

  @Column({ type: 'int', default: 30 })
  timeout_seconds!: number;

  @Column({ type: 'json', nullable: true })
  headers?: Record<string, string>;

  // Relations
  @Column()
  event_id!: number;

  @ManyToOne(() => EventEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'event_id' })
  event!: EventEntity;

  @OneToMany(() => WebhookLog, log => log.webhook)
  logs!: WebhookLog[];

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}

export enum WebhookLogStatus {
  SUCCESS = 'success',
  FAILED = 'failed',
  PENDING = 'pending',
  RETRYING = 'retrying',
  MAX_RETRIES_EXCEEDED = 'max_retries_exceeded'
}

@Entity('webhook_logs')
export class WebhookLog {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({
    type: 'enum',
    enum: WebhookEvent
  })
  event_type!: WebhookEvent;

  @Column({
    type: 'enum',
    enum: WebhookLogStatus,
    default: WebhookLogStatus.PENDING
  })
  status!: WebhookLogStatus;

  @Column({ type: 'json' })
  payload!: any;

  @Column({ type: 'text', nullable: true })
  request_body?: string;

  @Column({ type: 'timestamp', nullable: true })
  completed_at?: Date;

  @Column({ type: 'text', nullable: true })
  response_body?: string;

  @Column({ type: 'int', nullable: true })
  response_status?: number;

  @Column({ type: 'json', nullable: true })
  response_headers?: Record<string, string>;

  @Column({ type: 'text', nullable: true })
  error_message?: string;

  @Column({ type: 'int', default: 0 })
  retry_count!: number;

  @Column({ type: 'timestamp', nullable: true })
  next_retry_at?: Date;

  @Column({ type: 'int', nullable: true })
  processing_time_ms?: number;

  // Relations
  @Column()
  webhook_id!: number;

  @ManyToOne(() => Webhook, webhook => webhook.logs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'webhook_id' })
  webhook!: Webhook;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}

