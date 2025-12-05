import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { EventEntity } from '../../events/entities/event.entity';
import { QuestionAnswer } from './question-answer.entity';

export enum QuestionType {
  TEXT = 'text',
  EMAIL = 'email',
  NUMBER = 'number',
  SELECT = 'select',
  RADIO = 'radio',
  CHECKBOX = 'checkbox',
  TEXTAREA = 'textarea',
  DATE = 'date',
  TIME = 'time',
  DATETIME = 'datetime',
  FILE = 'file',
  URL = 'url',
  PHONE = 'phone'
}

@Entity('questions')
export class Question {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({
    type: 'enum',
    enum: QuestionType,
    default: QuestionType.TEXT
  })
  type!: QuestionType;

  @Column({ type: 'json', nullable: true })
  options?: string[];

  @Column({ type: 'boolean', default: false })
  is_required!: boolean;

  @Column({ type: 'boolean', default: true })
  is_active!: boolean;

  @Column({ type: 'int', default: 0 })
  sort_order!: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  placeholder?: string;

  @Column({ type: 'text', nullable: true })
  validation_rules?: string;

  // Relations
  @Column()
  event_id!: number;

  @ManyToOne(() => EventEntity, event => event.questions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'event_id' })
  event!: EventEntity;

  @OneToMany(() => QuestionAnswer, answer => answer.question)
  answers!: QuestionAnswer[];

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}

