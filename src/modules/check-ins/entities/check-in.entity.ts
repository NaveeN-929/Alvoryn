import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn, JoinColumn } from 'typeorm';
import { AttendeeEntity } from '../../attendees/entities/attendee.entity';
import { CheckInList } from './check-in-list.entity';
import { UserEntity } from '../../users/entities/user.entity';

@Entity('check_ins')
export class CheckIn {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column()
    attendee_id!: number;

    @Column()
    check_in_list_id!: number;

    @Column({ nullable: true })
    checked_in_by!: number;

    @Column({ type: 'timestamp' })
    checked_in_at!: Date;

    @Column({ type: 'text', nullable: true })
    notes?: string;

    @Column({ type: 'json', nullable: true })
    metadata?: any;

    @ManyToOne(() => AttendeeEntity, attendee => attendee.checkIns)
    @JoinColumn({ name: 'attendee_id' })
    attendee!: AttendeeEntity;

    @ManyToOne(() => CheckInList, checkInList => checkInList.checkIns)
    @JoinColumn({ name: 'check_in_list_id' })
    checkInList!: CheckInList;

    @ManyToOne(() => UserEntity)
    @JoinColumn({ name: 'checked_in_by' })
    checkedInBy!: UserEntity;

    @CreateDateColumn()
    created_at!: Date;

    @UpdateDateColumn()
    updated_at!: Date;
}
