import { Repository } from 'typeorm';
import { z } from 'zod';
import { AttendeeEntity, AttendeeStatus, CheckInStatus } from '../entities/attendee.entity';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { HttpError } from '../../../utils/http-error';

const createAttendeeSchema = z.object({
  first_name: z.string().min(1).max(255),
  last_name: z.string().min(1).max(255),
  email: z.string().email().max(255),
  phone: z.string().max(255).optional(),
  company: z.string().max(255).optional(),
  custom_fields: z.record(z.any()).optional(),
  notes: z.string().optional(),
  event_id: z.number(),
  product_id: z.number(),
  order_id: z.number().optional()
});

const updateAttendeeSchema = createAttendeeSchema.partial().omit({
  event_id: true,
  product_id: true,
  order_id: true
});

export type CreateAttendeeInput = z.infer<typeof createAttendeeSchema>;
export type UpdateAttendeeInput = z.infer<typeof updateAttendeeSchema>;

export class AttendeeService {
  private readonly repository: Repository<AttendeeEntity>;

  constructor() {
    this.repository = postgresDataSource.getRepository(AttendeeEntity);
  }

  async findById(id: number): Promise<AttendeeEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['event', 'order', 'product']
    });
  }

  async findByPublicId(publicId: string): Promise<AttendeeEntity | null> {
    return this.repository.findOne({
      where: { public_id: publicId },
      relations: ['event', 'order', 'product']
    });
  }

  async findByTicketReference(ticketReference: string): Promise<AttendeeEntity | null> {
    return this.repository.findOne({
      where: { ticket_reference: ticketReference },
      relations: ['event', 'order', 'product']
    });
  }

  async list(filters: {
    eventId?: number;
    orderId?: number;
    status?: AttendeeStatus;
    checkedIn?: boolean;
  } = {}): Promise<AttendeeEntity[]> {
    const where: any = {};

    if (filters.eventId) {
      where.event_id = filters.eventId;
    }

    if (filters.orderId) {
      where.order_id = filters.orderId;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.checkedIn !== undefined) {
      where.check_in_status = filters.checkedIn
        ? CheckInStatus.CHECKED_IN
        : CheckInStatus.NOT_CHECKED_IN;
    }

    return this.repository.find({
      where,
      relations: ['event', 'order', 'product'],
      order: { created_at: 'DESC' }
    });
  }

  async create(payload: CreateAttendeeInput): Promise<AttendeeEntity> {
    const data = createAttendeeSchema.parse(payload);

    const attendee = this.repository.create({
      ...data,
      public_id: this.generatePublicId(),
      ticket_reference: this.generateTicketReference(),
      status: AttendeeStatus.ACTIVE,
      check_in_status: CheckInStatus.NOT_CHECKED_IN
    });

    return this.repository.save(attendee);
  }

  async update(id: number, payload: UpdateAttendeeInput): Promise<AttendeeEntity> {
    const data = updateAttendeeSchema.parse(payload);

    const attendee = await this.findById(id);
    if (!attendee) {
      throw new HttpError(404, 'Attendee not found');
    }

    Object.assign(attendee, data);
    return this.repository.save(attendee);
  }

  async checkIn(id: number): Promise<AttendeeEntity> {
    const attendee = await this.findById(id);
    if (!attendee) {
      throw new HttpError(404, 'Attendee not found');
    }

    if (attendee.is_cancelled) {
      throw new HttpError(400, 'Cannot check in cancelled attendee');
    }

    if (attendee.is_checked_in) {
      throw new HttpError(400, 'Attendee is already checked in');
    }

    attendee.check_in_status = CheckInStatus.CHECKED_IN;
    attendee.checked_in_at = new Date();

    return this.repository.save(attendee);
  }

  async undoCheckIn(id: number): Promise<AttendeeEntity> {
    const attendee = await this.findById(id);
    if (!attendee) {
      throw new HttpError(404, 'Attendee not found');
    }

    attendee.check_in_status = CheckInStatus.NOT_CHECKED_IN;
    attendee.checked_in_at = undefined;

    return this.repository.save(attendee);
  }

  async cancel(id: number): Promise<AttendeeEntity> {
    const attendee = await this.findById(id);
    if (!attendee) {
      throw new HttpError(404, 'Attendee not found');
    }

    attendee.status = AttendeeStatus.CANCELLED;
    attendee.is_cancelled = true;
    attendee.cancelled_at = new Date();

    return this.repository.save(attendee);
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.repository.delete(id);
    return result.affected !== 0;
  }

  async getEventStats(eventId: number): Promise<any> {
    const total = await this.repository.count({ where: { event_id: eventId } });
    const checkedIn = await this.repository.count({
      where: {
        event_id: eventId,
        check_in_status: CheckInStatus.CHECKED_IN
      }
    });
    const cancelled = await this.repository.count({
      where: {
        event_id: eventId,
        status: AttendeeStatus.CANCELLED
      }
    });

    return {
      total_attendees: total,
      checked_in: checkedIn,
      not_checked_in: total - checkedIn,
      cancelled: cancelled,
      check_in_rate: total > 0 ? (checkedIn / total) * 100 : 0
    };
  }

  private generatePublicId(): string {
    return Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15);
  }

  async exportAttendees(eventId: number): Promise<any[]> {
    const attendees = await this.repository.find({
      where: { event_id: eventId },
      relations: ['event', 'product', 'order'],
      order: { created_at: 'DESC' }
    });

    return attendees.map(attendee => ({
      id: attendee.id,
      public_id: attendee.public_id,
      ticket_reference: attendee.ticket_reference,
      first_name: attendee.first_name,
      last_name: attendee.last_name,
      email: attendee.email,
      phone: attendee.phone,
      company: attendee.company,
      status: attendee.status,
      check_in_status: attendee.check_in_status,
      checked_in_at: attendee.checked_in_at,
      is_checked_in: attendee.is_checked_in,
      product: attendee.product ? {
        id: attendee.product.id,
        title: attendee.product.title
      } : null,
      order: attendee.order ? {
        id: attendee.order.id,
        order_number: attendee.order.order_number
      } : null,
      created_at: attendee.created_at,
      updated_at: attendee.updated_at
    }));
  }

  async resendTicket(attendeeId: number, eventId: number): Promise<boolean> {
    const attendee = await this.repository.findOne({
      where: { id: attendeeId, event_id: eventId },
      relations: ['event', 'product']
    });

    if (!attendee) {
      return false;
    }

    // TODO: Implement actual email sending logic
    // For now, just simulate success
    console.log(`Resending ticket for attendee ${attendee.email} (${attendee.ticket_reference})`);

    // In a real implementation, you would:
    // 1. Generate ticket PDF
    // 2. Send email with ticket attachment
    // 3. Log the action

    return true;
  }

  private generateTicketReference(): string {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `TKT-${timestamp.slice(-6)}${random}`;
  }

}

