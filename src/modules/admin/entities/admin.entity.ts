import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { UserEntity } from '../../users/entities/user.entity';
import { EventEntity } from '../../events/entities/event.entity';

export enum AdminActionType {
  USER_CREATED = 'user_created',
  USER_UPDATED = 'user_updated',
  USER_DELETED = 'user_deleted',
  USER_SUSPENDED = 'user_suspended',
  USER_ACTIVATED = 'user_activated',
  EVENT_CREATED = 'event_created',
  EVENT_UPDATED = 'event_updated',
  EVENT_DELETED = 'event_deleted',
  EVENT_PUBLISHED = 'event_published',
  EVENT_UNPUBLISHED = 'event_unpublished',
  ORDER_REFUNDED = 'order_refunded',
  ORDER_CANCELLED = 'order_cancelled',
  SYSTEM_SETTING_UPDATED = 'system_setting_updated',
  BULK_EMAIL_SENT = 'bulk_email_sent',
  DATA_EXPORT = 'data_export',
  DATA_IMPORT = 'data_import',
  PERMISSION_UPDATED = 'permission_updated'
}

@Entity('admin_logs')
export class AdminLog {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'enum', enum: AdminActionType })
  action_type!: AdminActionType;

  @Column({ type: 'varchar', length: 500 })
  description!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  resource_type?: string;

  @Column({ type: 'int', nullable: true })
  resource_id?: number;

  @Column({ type: 'json', nullable: true })
  old_values?: Record<string, any>;

  @Column({ type: 'json', nullable: true })
  new_values?: Record<string, any>;

  @Column({ type: 'varchar', length: 45, nullable: true })
  ip_address?: string;

  @Column({ type: 'text', nullable: true })
  user_agent?: string;

  // Foreign Keys
  @Column({ type: 'int' })
  admin_user_id!: number;

  @Column({ type: 'int', nullable: true })
  affected_user_id?: number;

  @Column({ type: 'int', nullable: true })
  event_id?: number;

  // Relationships
  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'admin_user_id' })
  admin_user!: UserEntity;

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'affected_user_id' })
  affected_user?: UserEntity;

  @ManyToOne(() => EventEntity, { nullable: true })
  @JoinColumn({ name: 'event_id' })
  event?: EventEntity;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}

@Entity('system_settings')
export class SystemSetting {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255, unique: true })
  key!: string;

  @Column({ type: 'text' })
  value!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description?: string;

  @Column({ type: 'varchar', length: 50, default: 'string' })
  type!: string; // string, number, boolean, json, text

  @Column({ type: 'boolean', default: false })
  is_public!: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  category?: string;

  // Foreign Keys
  @Column({ type: 'int', nullable: true })
  updated_by?: number;

  // Relationships
  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'updated_by' })
  updater?: UserEntity;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}

@Entity('user_roles')
export class AdminUserRole {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 100, unique: true })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'json' })
  permissions!: string[];

  @Column({ type: 'boolean', default: true })
  is_active!: boolean;

  @Column({ type: 'boolean', default: false })
  is_system_role!: boolean;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}

@Entity('user_permissions')
export class UserPermission {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'int' })
  user_id!: number;

  @Column({ type: 'int', nullable: true })
  role_id?: number;

  @Column({ type: 'json', nullable: true })
  custom_permissions?: string[];

  @Column({ type: 'boolean', default: true })
  is_active!: boolean;

  // Foreign Keys
  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: UserEntity;

  @ManyToOne(() => AdminUserRole, { nullable: true })
  @JoinColumn({ name: 'role_id' })
  role?: AdminUserRole;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}