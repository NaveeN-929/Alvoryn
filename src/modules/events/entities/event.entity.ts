import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, Index, OneToMany, OneToOne } from 'typeorm';
import { AccountEntity } from '../../accounts/entities/account.entity';
import { OrganizerEntity } from '../../organizers/entities/organizer.entity';
import { UserEntity } from '../../users/entities/user.entity';
import { Question } from '../../questions/entities/question.entity';
import { PromoCode } from '../../promo-codes/entities/promo-code.entity';
import { Message } from '../../messages/entities/message.entity';
import { Affiliate } from '../../affiliates/entities/affiliate.entity';
import { EventSettings } from '../../event-settings/entities/event-settings.entity';
import { Webhook } from '../../webhooks/entities/webhook.entity';
import { Report } from '../../reports/entities/report.entity';
import { Image } from '../../images/entities/image.entity';
import { CheckInList } from '../../check-ins/entities/check-in-list.entity';
import { CapacityAssignment } from '../../capacity-assignments/entities/capacity-assignment.entity';

export enum EventStatus {
  DRAFT = 'draft',
  LIVE = 'live',
  ENDED = 'ended',
  CANCELLED = 'cancelled'
}

export enum EventType {
  ONLINE = 'online',
  VENUE = 'venue',
  HYBRID = 'hybrid'
}

@Entity('events')
@Index(['slug'], { unique: true })
export class EventEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 255 })
  title!: string;

  @Column({ length: 255, unique: true })
  slug!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'text', nullable: true })
  short_description?: string;

  @Column({ type: 'timestamp' })
  start_date!: Date;

  @Column({ type: 'timestamp' })
  end_date!: Date;

  @Column({ length: 255, nullable: true })
  timezone?: string;

  @Column({ type: 'enum', enum: EventType, default: EventType.VENUE })
  type!: EventType;

  @Column({ type: 'enum', enum: EventStatus, default: EventStatus.DRAFT })
  status!: EventStatus;

  // Location fields
  @Column({ type: 'text', nullable: true })
  venue_name?: string;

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

  @Column({ type: 'decimal', precision: 10, scale: 8, nullable: true })
  latitude?: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, nullable: true })
  longitude?: number;

  // Online event fields
  @Column({ type: 'text', nullable: true })
  online_event_url?: string;

  @Column({ type: 'text', nullable: true })
  online_event_instructions?: string;

  // Media
  @Column({ type: 'text', nullable: true })
  cover_image_path?: string;

  // Removed duplicate images property - using relationship instead

  // Settings
  @Column({ type: 'boolean', default: true })
  is_public!: boolean;

  @Column({ type: 'integer', nullable: true })
  max_attendees?: number;

  @Column({ length: 255, nullable: true })
  currency?: string;

  @Column({ type: 'text', nullable: true })
  tags?: string;

  // SEO
  @Column({ type: 'text', nullable: true })
  seo_title?: string;

  @Column({ type: 'text', nullable: true })
  seo_description?: string;

  @Column({ type: 'text', nullable: true })
  seo_keywords?: string;

  // Relations
  @Column({ nullable: true })
  account_id!: number | null;

  @Column()
  organizer_id!: number;

  @Column()
  created_by!: number;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  // Navigation properties
  @ManyToOne(() => AccountEntity, { nullable: true })
  @JoinColumn({ name: 'account_id' })
  account?: AccountEntity;

  @ManyToOne(() => OrganizerEntity)
  @JoinColumn({ name: 'organizer_id' })
  organizer!: OrganizerEntity;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'created_by' })
  creator!: UserEntity;

  @OneToMany(() => Question, question => question.event)
  questions!: Question[];

  @OneToMany(() => PromoCode, promoCode => promoCode.event)
  promo_codes!: PromoCode[];

  @OneToMany(() => Message, message => message.event)
  messages!: Message[];

  @OneToMany(() => Affiliate, affiliate => affiliate.event)
  affiliates!: Affiliate[];

  @OneToOne(() => EventSettings, settings => settings.event)
  settings!: EventSettings;

  @OneToMany(() => Webhook, webhook => webhook.event)
  webhooks!: Webhook[];

  @OneToMany(() => Report, report => report.event)
  reports!: Report[];

  @OneToMany(() => Image, image => image.event)
  images!: Image[];

  @OneToMany(() => CheckInList, checkInList => checkInList.event)
  checkInLists!: CheckInList[];

  @OneToMany(() => CapacityAssignment, capacityAssignment => capacityAssignment.event)
  capacityAssignments!: CapacityAssignment[];
}

