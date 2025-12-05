import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Question } from './question.entity';
import { AttendeeEntity } from '../../attendees/entities/attendee.entity';
import { OrderEntity } from '../../orders/entities/order.entity';

@Entity('question_answers')
export class QuestionAnswer {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'text' })
  answer!: string;

  // Relations
  @Column()
  question_id!: number;

  @ManyToOne(() => Question, question => question.answers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'question_id' })
  question!: Question;

  @Column({ nullable: true })
  attendee_id?: number;

  @ManyToOne(() => AttendeeEntity, attendee => attendee.question_answers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'attendee_id' })
  attendee?: AttendeeEntity;

  @Column({ nullable: true })
  order_id?: number;

  @ManyToOne(() => OrderEntity, order => order.question_answers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order?: OrderEntity;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}

