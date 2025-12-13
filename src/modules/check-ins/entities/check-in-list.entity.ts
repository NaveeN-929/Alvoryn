import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn, UpdateDateColumn, JoinColumn } from 'typeorm';
import { EventEntity } from '../../events/entities/event.entity';
import { CheckIn } from './check-in.entity';

@Entity('check_in_lists')
export class CheckInList {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: 'varchar', length: 255 })
    name!: string;

    @Column({ type: 'text', nullable: true })
    description?: string;

    @Column({ type: 'boolean', default: true })
    is_active!: boolean;

    @Column({ type: 'timestamp', nullable: true })
    starts_at?: Date;

    @Column({ type: 'timestamp', nullable: true })
    ends_at?: Date;

    @Column({ type: 'json', nullable: true })
    settings?: any;

    @Column()
    event_id!: number;

    @ManyToOne(() => EventEntity, event => event.checkInLists)
    @JoinColumn({ name: 'event_id' })
    event!: EventEntity;

    @OneToMany(() => CheckIn, checkIn => checkIn.checkInList)
    checkIns!: CheckIn[];

    @CreateDateColumn()
    created_at!: Date;

    @UpdateDateColumn()
    updated_at!: Date;
}
