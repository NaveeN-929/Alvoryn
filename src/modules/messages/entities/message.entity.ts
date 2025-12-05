import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { EventEntity } from '../../events/entities/event.entity';
import { UserEntity } from '../../users/entities/user.entity';

export enum MessageType {
  BROADCAST = 'broadcast',
  TARGETED = 'targeted',
  ANNOUNCEMENT = 'announcement'
}

export enum MessageStatus {
  DRAFT = 'draft',
  SCHEDULED = 'scheduled',
  SENDING = 'sending',
  SENT = 'sent',
  FAILED = 'failed',
  CANCELLED = 'cancelled'
}

export enum RecipientType {
  ALL_ATTENDEES = 'all_attendees',
  CHECKED_IN_ATTENDEES = 'checked_in_attendees',
  NOT_CHECKED_IN_ATTENDEES = 'not_checked_in_attendees',
  SPECIFIC_ATTENDEES = 'specific_attendees',
  PRODUCT_PURCHASERS = 'product_purchasers'
}

@Entity('messages')
export class Message {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  subject!: string;

  @Column({ type: 'text' })
  content!: string;

  @Column({
    type: 'enum',
    enum: MessageType,
    default: MessageType.BROADCAST
  })
  type!: MessageType;

  @Column({
    type: 'enum',
    enum: MessageStatus,
    default: MessageStatus.DRAFT
  })
  status!: MessageStatus;

  @Column({
    type: 'enum',
    enum: RecipientType,
    default: RecipientType.ALL_ATTENDEES
  })
  recipient_type!: RecipientType;

  @Column({ type: 'json', nullable: true })
  recipient_criteria?: {
    attendee_ids?: number[];
    product_ids?: number[];
    tags?: string[];
    [key: string]: any;
  };

  @Column({ type: 'int', default: 0 })
  total_recipients!: number;

  @Column({ type: 'int', default: 0 })
  sent_count!: number;

  @Column({ type: 'int', default: 0 })
  failed_count!: number;

  @Column({ type: 'timestamp', nullable: true })
  scheduled_at?: Date;

  @Column({ type: 'timestamp', nullable: true })
  sent_at?: Date;

  @Column({ type: 'text', nullable: true })
  failure_reason?: string;

  @Column({ type: 'boolean', default: false })
  is_html!: boolean;

  @Column({ type: 'json', nullable: true })
  attachments?: string[];

  // Relations
  @Column()
  event_id!: number;

  @ManyToOne(() => EventEntity, event => event.messages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'event_id' })
  event!: EventEntity;

  @Column()
  created_by!: number;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'created_by' })
  creator!: UserEntity;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  // Computed properties
  get success_rate(): number {
    if (this.total_recipients === 0) return 0;
    return (this.sent_count / this.total_recipients) * 100;
  }

  get is_completed(): boolean {
    return this.status === MessageStatus.SENT || this.status === MessageStatus.FAILED;
  }

  get can_be_cancelled(): boolean {
    return this.status === MessageStatus.DRAFT || this.status === MessageStatus.SCHEDULED;
  }
}

