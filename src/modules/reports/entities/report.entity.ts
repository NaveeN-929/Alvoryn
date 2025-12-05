import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { EventEntity } from '../../events/entities/event.entity';
import { UserEntity } from '../../users/entities/user.entity';

export enum ReportType {
  SALES = 'sales',
  ATTENDANCE = 'attendance',
  REVENUE = 'revenue',
  CONVERSION = 'conversion',
  TRAFFIC = 'traffic',
  CUSTOM = 'custom'
}

export enum ReportFormat {
  JSON = 'json',
  CSV = 'csv',
  PDF = 'pdf',
  EXCEL = 'excel'
}

export enum ReportStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed'
}

@Entity('reports')
export class Report {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'enum', enum: ReportType })
  type!: ReportType;

  @Column({ type: 'enum', enum: ReportFormat, default: ReportFormat.JSON })
  format!: ReportFormat;

  @Column({ type: 'enum', enum: ReportStatus, default: ReportStatus.PENDING })
  status!: ReportStatus;

  @Column({ type: 'json', nullable: true })
  filters?: any;

  @Column({ type: 'json', nullable: true })
  data?: any;

  @Column({ type: 'varchar', length: 500, nullable: true })
  file_path?: string;

  @Column({ type: 'int', default: 0 })
  file_size!: number;

  @Column({ type: 'timestamp', nullable: true })
  date_from?: Date;

  @Column({ type: 'timestamp', nullable: true })
  date_to?: Date;

  @Column({ type: 'timestamp', nullable: true })
  generated_at?: Date;

  @Column({ type: 'timestamp', nullable: true })
  expires_at?: Date;

  @Column({ type: 'boolean', default: false })
  is_scheduled!: boolean;

  @Column({ type: 'varchar', length: 100, nullable: true })
  schedule_frequency?: string; // daily, weekly, monthly

  @Column({ type: 'timestamp', nullable: true })
  next_run_at?: Date;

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