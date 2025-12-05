import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { EventEntity } from '../../events/entities/event.entity';
import { UserEntity } from '../../users/entities/user.entity';

export enum ImageType {
  EVENT_BANNER = 'event_banner',
  EVENT_LOGO = 'event_logo',
  EVENT_GALLERY = 'event_gallery',
  PRODUCT_IMAGE = 'product_image',
  ORGANIZER_LOGO = 'organizer_logo',
  EMAIL_TEMPLATE = 'email_template',
  SOCIAL_MEDIA = 'social_media',
  OTHER = 'other'
}

export enum ImageStatus {
  UPLOADING = 'uploading',
  PROCESSING = 'processing',
  ACTIVE = 'active',
  ARCHIVED = 'archived',
  FAILED = 'failed'
}

@Entity('images')
export class Image {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  filename!: string;

  @Column({ type: 'varchar', length: 255 })
  original_name!: string;

  @Column({ type: 'varchar', length: 100 })
  mime_type!: string;

  @Column({ type: 'bigint' })
  file_size!: number;

  @Column({ type: 'int', nullable: true })
  width?: number;

  @Column({ type: 'int', nullable: true })
  height?: number;

  @Column({ type: 'varchar', length: 500 })
  file_path!: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  url?: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  thumbnail_path?: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  thumbnail_url?: string;

  @Column({ type: 'enum', enum: ImageType, default: ImageType.OTHER })
  type!: ImageType;

  @Column({ type: 'enum', enum: ImageStatus, default: ImageStatus.UPLOADING })
  status!: ImageStatus;

  @Column({ type: 'varchar', length: 255, nullable: true })
  alt_text?: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'int', default: 0 })
  sort_order!: number;

  @Column({ type: 'json', nullable: true })
  metadata?: any;

  @Column({ type: 'boolean', default: false })
  is_public!: boolean;

  @Column({ type: 'int', default: 0 })
  download_count!: number;

  // Foreign Keys
  @Column({ type: 'int', nullable: true })
  event_id?: number;

  @Column({ type: 'int', nullable: true })
  product_id?: number;

  @Column({ type: 'int', nullable: true })
  organizer_id?: number;

  @Column({ type: 'int' })
  uploaded_by!: number;

  // Relationships
  @ManyToOne(() => EventEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'event_id' })
  event?: EventEntity;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'uploaded_by' })
  uploader!: UserEntity;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}