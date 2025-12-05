import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { EventEntity } from '../../events/entities/event.entity';

@Entity('event_settings')
export class EventSettings {
  @PrimaryGeneratedColumn()
  id!: number;

  // Ticket Settings
  @Column({ type: 'boolean', default: true })
  allow_search_engine_indexing!: boolean;

  @Column({ type: 'boolean', default: false })
  require_attendee_approval!: boolean;

  @Column({ type: 'boolean', default: false })
  hide_getting_started_page!: boolean;

  @Column({ type: 'boolean', default: true })
  show_attendee_count!: boolean;

  @Column({ type: 'boolean', default: false })
  show_remaining_tickets!: boolean;

  @Column({ type: 'int', nullable: true })
  max_tickets_per_order?: number;

  @Column({ type: 'int', nullable: true })
  reserve_stock_duration_minutes?: number;

  // Registration Settings
  @Column({ type: 'boolean', default: false })
  require_terms_acceptance!: boolean;

  @Column({ type: 'text', nullable: true })
  terms_and_conditions?: string;

  @Column({ type: 'boolean', default: false })
  collect_user_data!: boolean;

  @Column({ type: 'json', nullable: true })
  required_attendee_fields?: string[];

  @Column({ type: 'json', nullable: true })
  optional_attendee_fields?: string[];

  // Email Settings
  @Column({ type: 'boolean', default: true })
  send_order_confirmation_email!: boolean;

  @Column({ type: 'boolean', default: true })
  send_order_refund_email!: boolean;

  @Column({ type: 'boolean', default: false })
  send_order_update_email!: boolean;

  @Column({ type: 'boolean', default: true })
  send_ticket_email!: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  order_confirmation_email_template?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  ticket_email_template?: string;

  // Check-in Settings
  @Column({ type: 'boolean', default: false })
  enable_offline_checkin!: boolean;

  @Column({ type: 'boolean', default: false })
  enable_duplicate_checkin!: boolean;

  @Column({ type: 'boolean', default: true })
  enable_checkin_notifications!: boolean;

  // Payment Settings
  @Column({ type: 'json', nullable: true })
  payment_methods?: string[];

  @Column({ type: 'varchar', length: 255, default: 'USD' })
  currency!: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  payment_processing_fee_percentage?: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  payment_processing_fee_fixed?: number;

  // SEO Settings
  @Column({ type: 'text', nullable: true })
  seo_title?: string;

  @Column({ type: 'text', nullable: true })
  seo_description?: string;

  @Column({ type: 'text', nullable: true })
  seo_keywords?: string;

  @Column({ type: 'text', nullable: true })
  social_share_image?: string;

  // Appearance Settings
  @Column({ type: 'varchar', length: 255, nullable: true })
  primary_color?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  secondary_color?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  background_color?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  text_color?: string;

  @Column({ type: 'text', nullable: true })
  custom_css?: string;

  @Column({ type: 'text', nullable: true })
  custom_javascript?: string;

  // Privacy Settings
  @Column({ type: 'boolean', default: false })
  enable_privacy_policy!: boolean;

  @Column({ type: 'text', nullable: true })
  privacy_policy_text?: string;

  @Column({ type: 'boolean', default: true })
  allow_cookies!: boolean;

  // Notification Settings
  @Column({ type: 'boolean', default: true })
  notify_on_new_order!: boolean;

  @Column({ type: 'boolean', default: false })
  notify_on_order_update!: boolean;

  @Column({ type: 'boolean', default: false })
  notify_on_attendee_checkin!: boolean;

  @Column({ type: 'json', nullable: true })
  notification_emails?: string[];

  // Relations
  @Column({ unique: true })
  event_id!: number;

  @OneToOne(() => EventEntity, event => event.settings, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'event_id' })
  event!: EventEntity;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}

