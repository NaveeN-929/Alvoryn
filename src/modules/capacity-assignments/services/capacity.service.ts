import { Repository } from 'typeorm';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { CapacityAssignment } from '../entities/capacity-assignment.entity';
import { EventEntity } from '../../events/entities/event.entity';
import { ProductEntity } from '../../products/entities/product.entity';

export interface CreateCapacityAssignmentDto {
  name: string;
  description?: string;
  capacity: number;
  is_active?: boolean;
  event_id: number;
  settings?: any;
}

export interface UpdateCapacityAssignmentDto {
  name?: string;
  description?: string;
  capacity?: number;
  is_active?: boolean;
  settings?: any;
}

export interface AssignProductToCapacityDto {
  product_id: number;
  capacity_assignment_id: number;
}

export class CapacityService {
  private capacityRepository: Repository<CapacityAssignment>;
  private eventRepository: Repository<EventEntity>;
  private productRepository: Repository<ProductEntity>;

  constructor() {
    this.capacityRepository = postgresDataSource.getRepository(CapacityAssignment);
    this.eventRepository = postgresDataSource.getRepository(EventEntity);
    this.productRepository = postgresDataSource.getRepository(ProductEntity);
  }

  async createCapacityAssignment(data: CreateCapacityAssignmentDto): Promise<CapacityAssignment> {
    const event = await this.eventRepository.findOne({ where: { id: data.event_id } });
    if (!event) {
      throw new Error('Event not found');
    }

    const capacityAssignment = this.capacityRepository.create();
    Object.assign(capacityAssignment, data);
    capacityAssignment.used_capacity = 0;

    return await this.capacityRepository.save(capacityAssignment);
  }

  async getCapacityAssignments(eventId: number, page: number = 1, limit: number = 20): Promise<{ data: CapacityAssignment[], total: number }> {
    const [data, total] = await this.capacityRepository.findAndCount({
      where: { event_id: eventId },
      relations: ['event', 'products'],
      order: { created_at: 'DESC' },
      take: limit,
      skip: (page - 1) * limit
    });

    return { data, total };
  }

  async getCapacityAssignmentById(id: number): Promise<CapacityAssignment | null> {
    return await this.capacityRepository.findOne({
      where: { id },
      relations: ['event', 'products']
    });
  }

  async updateCapacityAssignment(id: number, data: UpdateCapacityAssignmentDto): Promise<CapacityAssignment | null> {
    await this.capacityRepository.update(id, data);
    return await this.getCapacityAssignmentById(id);
  }

  async deleteCapacityAssignment(id: number): Promise<boolean> {
    // First, remove capacity assignment from all products
    await this.productRepository.update(
      { capacity_assignment_id: id },
      { capacity_assignment_id: null as any }
    );

    const result = await this.capacityRepository.delete(id);
    return result.affected! > 0;
  }

  async assignProductToCapacity(data: AssignProductToCapacityDto): Promise<ProductEntity | null> {
    const product = await this.productRepository.findOne({ where: { id: data.product_id } });
    if (!product) {
      throw new Error('Product not found');
    }

    const capacityAssignment = await this.capacityRepository.findOne({ where: { id: data.capacity_assignment_id } });
    if (!capacityAssignment) {
      throw new Error('Capacity assignment not found');
    }

    // Ensure product belongs to same event as capacity assignment
    if (product.event_id !== capacityAssignment.event_id) {
      throw new Error('Product and capacity assignment must belong to the same event');
    }

    await this.productRepository.update(data.product_id, {
      capacity_assignment_id: data.capacity_assignment_id
    });

    return await this.productRepository.findOne({
      where: { id: data.product_id },
      relations: ['capacityAssignment']
    });
  }

  async removeProductFromCapacity(productId: number): Promise<ProductEntity | null> {
    await this.productRepository.update(productId, {
      capacity_assignment_id: null as any
    });

    return await this.productRepository.findOne({
      where: { id: productId },
      relations: ['capacityAssignment']
    });
  }

  async updateUsedCapacity(capacityAssignmentId: number, change: number): Promise<CapacityAssignment | null> {
    const assignment = await this.capacityRepository.findOne({ where: { id: capacityAssignmentId } });
    if (!assignment) {
      return null;
    }

    const newUsedCapacity = Math.max(0, assignment.used_capacity + change);

    await this.capacityRepository.update(capacityAssignmentId, {
      used_capacity: newUsedCapacity
    });

    return await this.getCapacityAssignmentById(capacityAssignmentId);
  }

  async getCapacityStats(eventId: number): Promise<{
    total_assignments: number;
    total_capacity: number;
    total_used: number;
    utilization_rate: number;
    assignments: Array<{
      id: number;
      name: string;
      capacity: number;
      used_capacity: number;
      remaining_capacity: number;
      utilization_rate: number;
    }>;
  }> {
    const assignments = await this.capacityRepository.find({
      where: { event_id: eventId, is_active: true }
    });

    const totalCapacity = assignments.reduce((sum, assignment) => sum + assignment.capacity, 0);
    const totalUsed = assignments.reduce((sum, assignment) => sum + assignment.used_capacity, 0);
    const utilizationRate = totalCapacity > 0 ? (totalUsed / totalCapacity) * 100 : 0;

    const assignmentStats = assignments.map(assignment => ({
      id: assignment.id,
      name: assignment.name,
      capacity: assignment.capacity,
      used_capacity: assignment.used_capacity,
      remaining_capacity: assignment.capacity - assignment.used_capacity,
      utilization_rate: assignment.capacity > 0 ? (assignment.used_capacity / assignment.capacity) * 100 : 0
    }));

    return {
      total_assignments: assignments.length,
      total_capacity: totalCapacity,
      total_used: totalUsed,
      utilization_rate: Math.round(utilizationRate * 100) / 100,
      assignments: assignmentStats
    };
  }

  async checkCapacityAvailability(capacityAssignmentId: number, requestedQuantity: number): Promise<{
    available: boolean;
    remaining_capacity: number;
    message: string;
  }> {
    const assignment = await this.capacityRepository.findOne({ where: { id: capacityAssignmentId } });

    if (!assignment) {
      return {
        available: false,
        remaining_capacity: 0,
        message: 'Capacity assignment not found'
      };
    }

    if (!assignment.is_active) {
      return {
        available: false,
        remaining_capacity: 0,
        message: 'Capacity assignment is not active'
      };
    }

    const remainingCapacity = assignment.capacity - assignment.used_capacity;
    const available = remainingCapacity >= requestedQuantity;

    return {
      available,
      remaining_capacity: remainingCapacity,
      message: available
        ? `${remainingCapacity} spots remaining`
        : `Only ${remainingCapacity} spots available, but ${requestedQuantity} requested`
    };
  }
}