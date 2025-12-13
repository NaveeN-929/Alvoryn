import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { EventEntity } from '../../events/entities/event.entity';
import { OrderEntity } from '../../orders/entities/order.entity';
import { ProductEntity } from '../../products/entities/product.entity';
import { QuestionAnswer } from '../../questions/entities/question-answer.entity';
import { CheckIn } from '../../check-ins/entities/check-in.entity';

export enum AttendeeStatus {
  ACTIVE = 'active',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded'
}

export enum CheckInStatus {
  NOT_CHECKED_IN = 'not_checked_in',
  CHECKED_IN = 'checked_in'
}

@Entity('attendees')
export class AttendeeEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 255, unique: true })
  public_id!: string;

  @Column({ length: 255, unique: true })
  ticket_reference!: string;

  @Column({ length: 255 })
  first_name!: string;

  @Column({ length: 255 })
  last_name!: string;

  @Column({ length: 255 })
  email!: string;

  @Column({ length: 255, nullable: true })
  phone?: string;

  @Column({ length: 255, nullable: true })
  company?: string;

  @Column({ type: 'enum', enum: AttendeeStatus, default: AttendeeStatus.ACTIVE })
  status!: AttendeeStatus;

  @Column({ type: 'enum', enum: CheckInStatus, default: CheckInStatus.NOT_CHECKED_IN })
  check_in_status!: CheckInStatus;

  @Column({ type: 'timestamp', nullable: true })
  checked_in_at?: Date;

  @Column({ type: 'json', nullable: true })
  custom_fields?: Record<string, any>;

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @Column({ type: 'boolean', default: false })
  is_cancelled!: boolean;

  @Column({ type: 'timestamp', nullable: true })
  cancelled_at?: Date;

  @Column()
  event_id!: number;

  @Column({ nullable: true })
  order_id?: number;

  @Column()
  product_id!: number;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @ManyToOne(() => EventEntity)
  @JoinColumn({ name: 'event_id' })
  event!: EventEntity;

  @ManyToOne(() => OrderEntity, { nullable: true })
  @JoinColumn({ name: 'order_id' })
  order?: OrderEntity;

  @ManyToOne(() => ProductEntity)
  @JoinColumn({ name: 'product_id' })
  product!: ProductEntity;

  @OneToMany(() => QuestionAnswer, answer => answer.attendee)
  question_answers!: QuestionAnswer[];

  @OneToMany(() => CheckIn, checkIn => checkIn.attendee)
  checkIns!: CheckIn[];

  get full_name(): string {
    return `${this.first_name} ${this.last_name}`.trim();
  }

  get is_checked_in(): boolean {
    return this.check_in_status === CheckInStatus.CHECKED_IN;
  }
}

