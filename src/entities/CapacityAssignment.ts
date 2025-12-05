import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn, JoinColumn, OneToMany } from 'typeorm';
import { EventEntity } from '../modules/events/entities/event.entity';
import { ProductEntity } from '../modules/products/entities/product.entity';

@Entity('capacity_assignments')
export class CapacityAssignment {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: 'varchar', length: 255 })
    name!: string;

    @Column({ type: 'text', nullable: true })
    description?: string;

    @Column({ type: 'int' })
    capacity!: number;

    @Column({ type: 'int', default: 0 })
    used_capacity!: number;

    @Column({ type: 'boolean', default: true })
    is_active!: boolean;

    @Column()
    event_id!: number;

    @Column({ type: 'json', nullable: true })
    settings?: any;

    @ManyToOne(() => EventEntity, event => event.capacityAssignments)
    @JoinColumn({ name: 'event_id' })
    event!: EventEntity;

    @OneToMany(() => ProductEntity, product => product.capacityAssignment)
    products!: ProductEntity[];

    @CreateDateColumn()
    created_at!: Date;

    @UpdateDateColumn()
    updated_at!: Date;
}
