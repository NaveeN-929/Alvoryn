import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { AccountEntity } from '../../accounts/entities/account.entity';
import { UserEntity } from '../../users/entities/user.entity';
import { EventEntity } from '../../events/entities/event.entity';

export enum OrganizerStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended'
}

@Entity('organizers')
export class OrganizerEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 255 })
  name!: string;

  @Column({ length: 255, unique: true, nullable: true })
  slug!: string;

  @Column({ length: 255, nullable: true })
  email?: string;

  @Column({ length: 255, nullable: true })
  phone?: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'text', nullable: true })
  website?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  logo_url?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  banner_url?: string;

  @Column({ type: 'text', nullable: true })
  address?: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city?: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  state?: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  zip_code?: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  country?: string;

  @Column({ type: 'enum', enum: OrganizerStatus, default: OrganizerStatus.ACTIVE })
  status!: OrganizerStatus;

  @Column({ type: 'json', nullable: true })
  settings?: any;

  @Column({ type: 'json', nullable: true })
  social_links?: any;

  @Column({ nullable: true })
  account_id?: number;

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

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'created_by' })
  creator!: UserEntity;

  @OneToMany(() => EventEntity, event => event.organizer)
  events!: EventEntity[];
}
