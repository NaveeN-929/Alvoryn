import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { EventEntity } from '../../events/entities/event.entity';
import { UserEntity } from '../../users/entities/user.entity';

export enum EmailTemplateType {
  ORDER_CONFIRMATION = 'order_confirmation',
  TICKET_PURCHASED = 'ticket_purchased',
  ORDER_CANCELLED = 'order_cancelled',
  ORDER_REFUNDED = 'order_refunded',
  EVENT_REMINDER = 'event_reminder',
  EVENT_UPDATE = 'event_update',
  EVENT_CANCELLED = 'event_cancelled',
  CHECK_IN_CONFIRMATION = 'check_in_confirmation',
  CUSTOM = 'custom'
}

export enum EmailTemplateStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  DRAFT = 'draft'
}

@Entity('email_templates')
export class EmailTemplate {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 500 })
  subject!: string;

  @Column({ type: 'enum', enum: EmailTemplateType })
  type!: EmailTemplateType;

  @Column({ type: 'text' })
  html_content!: string;

  @Column({ type: 'text', nullable: true })
  text_content?: string;

  @Column({ type: 'enum', enum: EmailTemplateStatus, default: EmailTemplateStatus.DRAFT })
  status!: EmailTemplateStatus;

  @Column({ type: 'json', nullable: true })
  variables?: Record<string, any>;

  @Column({ type: 'varchar', length: 255, nullable: true })
  sender_name?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  sender_email?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  reply_to?: string;

  @Column({ type: 'boolean', default: false })
  is_default!: boolean;

  @Column({ type: 'json', nullable: true })
  send_conditions?: any;

  @Column({ type: 'int', nullable: true })
  delay_minutes?: number;

  @Column({ type: 'json', nullable: true })
  attachments?: any[];

  // Foreign Keys
  @Column({ type: 'int' })
  event_id!: number;

  @Column({ type: 'int' })
  created_by!: number;

  // Relationships
  @ManyToOne(() => EventEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'event_id' })
  event!: EventEntity;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'created_by' })
  creator!: UserEntity;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}

@Entity('email_logs')
export class EmailLog {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  recipient_email!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  recipient_name?: string;

  @Column({ type: 'varchar', length: 500 })
  subject!: string;

  @Column({ type: 'enum', enum: EmailTemplateType })
  template_type!: EmailTemplateType;

  @Column({ type: 'varchar', length: 50, default: 'pending' })
  status!: string; // pending, sent, failed, bounced

  @Column({ type: 'text', nullable: true })
  error_message?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  message_id?: string;

  @Column({ type: 'timestamp', nullable: true })
  sent_at?: Date;

  @Column({ type: 'timestamp', nullable: true })
  opened_at?: Date;

  @Column({ type: 'timestamp', nullable: true })
  clicked_at?: Date;

  @Column({ type: 'int', default: 0 })
  retry_count!: number;

  @Column({ type: 'json', nullable: true })
  variables_used?: Record<string, any>;

  // Foreign Keys
  @Column({ type: 'int' })
  template_id!: number;

  @Column({ type: 'int' })
  event_id!: number;

  @Column({ type: 'int', nullable: true })
  order_id?: number;

  @Column({ type: 'int', nullable: true })
  attendee_id?: number;

  // Relationships
  @ManyToOne(() => EmailTemplate, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'template_id' })
  template!: EmailTemplate;

  @ManyToOne(() => EventEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'event_id' })
  event!: EventEntity;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}