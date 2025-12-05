import { Repository } from 'typeorm';
import { z } from 'zod';
import { EventEntity, EventStatus, EventType } from '../entities/event.entity';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { HttpError } from '../../../utils/http-error';

const createEventSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  short_description: z.string().optional(),
  start_date: z.string().datetime().or(z.date()),
  end_date: z.string().datetime().or(z.date()),
  timezone: z.string().default('UTC'),
  type: z.nativeEnum(EventType).default(EventType.VENUE),
  venue_name: z.string().optional(),
  address_line_1: z.string().optional(),
  address_line_2: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  postal_code: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  online_event_url: z.string().url().optional().or(z.literal('')),
  online_event_instructions: z.string().optional(),
  is_public: z.boolean().default(true),
  max_attendees: z.number().int().positive().optional(),
  currency: z.string().default('USD'),
  tags: z.string().optional(),
  seo_title: z.string().optional(),
  seo_description: z.string().optional(),
  seo_keywords: z.string().optional(),
  organizer_id: z.coerce.number(),
  account_id: z.number().nullable(),
  created_by: z.number()
});

const updateEventSchema = createEventSchema.partial().omit({
  account_id: true,
  created_by: true
}).extend({
  slug: z.string().optional()
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export class EventService {
  private readonly repository: Repository<EventEntity>;

  constructor() {
    this.repository = postgresDataSource.getRepository(EventEntity);
  }

  async findById(id: number): Promise<EventEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['account', 'organizer', 'creator']
    });
  }

  async findBySlug(slug: string): Promise<EventEntity | null> {
    return this.repository.findOne({
      where: { slug },
      relations: ['account', 'organizer', 'creator']
    });
  }

  async list(filters: {
    accountId?: number;
    organizerId?: number;
    status?: EventStatus;
    isPublic?: boolean;
    upcoming?: boolean;
  } = {}): Promise<EventEntity[]> {
    const where: any = {};

    if (filters.accountId) {
      where.account_id = filters.accountId;
    }

    if (filters.organizerId) {
      where.organizer_id = filters.organizerId;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.isPublic !== undefined) {
      where.is_public = filters.isPublic;
    }

    const query = this.repository.createQueryBuilder('event')
      .leftJoinAndSelect('event.account', 'account')
      .leftJoinAndSelect('event.organizer', 'organizer')
      .leftJoinAndSelect('event.creator', 'creator')
      .where(where);

    if (filters.upcoming) {
      query.andWhere('event.start_date > :now', { now: new Date() });
    }

    return query
      .orderBy('event.start_date', 'ASC')
      .getMany();
  }

  async create(payload: CreateEventInput): Promise<EventEntity> {
    const data = createEventSchema.parse(payload);

    // Convert string dates to Date objects
    if (typeof data.start_date === 'string') {
      data.start_date = new Date(data.start_date);
    }
    if (typeof data.end_date === 'string') {
      data.end_date = new Date(data.end_date);
    }

    // Validate date logic
    if (data.start_date >= data.end_date) {
      throw new HttpError(400, 'End date must be after start date');
    }

    // Generate slug from title
    const slug = this.generateSlug(data.title);

    // Check if slug already exists
    const existing = await this.findBySlug(slug);
    if (existing) {
      throw new HttpError(409, 'Event with similar title already exists');
    }

    const event = this.repository.create({
      ...data,
      slug,
      status: EventStatus.DRAFT
    });

    return this.repository.save(event);
  }

  async update(id: number, payload: UpdateEventInput): Promise<EventEntity> {
    const data = updateEventSchema.parse(payload);

    const event = await this.findById(id);
    if (!event) {
      throw new HttpError(404, 'Event not found');
    }

    // Convert string dates to Date objects if provided
    if (data.start_date) {
      data.start_date = typeof data.start_date === 'string'
        ? new Date(data.start_date)
        : data.start_date;
    }
    if (data.end_date) {
      data.end_date = typeof data.end_date === 'string'
        ? new Date(data.end_date)
        : data.end_date;
    }

    // Validate date logic if both dates are being updated
    const startDate = data.start_date || event.start_date;
    const endDate = data.end_date || event.end_date;

    if (startDate >= endDate) {
      throw new HttpError(400, 'End date must be after start date');
    }

    // Update slug if title changes
    if (data.title && data.title !== event.title) {
      const newSlug = this.generateSlug(data.title);
      const existing = await this.findBySlug(newSlug);
      if (existing && existing.id !== id) {
        throw new HttpError(409, 'Event with similar title already exists');
      }
      data.slug = newSlug;
    }

    Object.assign(event, data);
    return this.repository.save(event);
  }

  async updateStatus(id: number, status: EventStatus): Promise<EventEntity> {
    const event = await this.findById(id);
    if (!event) {
      throw new HttpError(404, 'Event not found');
    }

    event.status = status;
    return this.repository.save(event);
  }

  async duplicate(id: number, createdBy: number): Promise<EventEntity> {
    const originalEvent = await this.findById(id);
    if (!originalEvent) {
      throw new HttpError(404, 'Event not found');
    }

    const { id: _, slug: __, created_at: ___, updated_at: ____, ...eventData } = originalEvent;

    const duplicatedEvent = await this.create({
      ...eventData,
      title: `${originalEvent.title} (Copy)`,
      status: EventStatus.DRAFT,
      created_by: createdBy
    } as CreateEventInput);

    return duplicatedEvent;
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.repository.delete(id);
    return result.affected !== 0;
  }

  async getStats(id: number): Promise<any> {
    const event = await this.findById(id);
    if (!event) {
      throw new HttpError(404, 'Event not found');
    }

    // TODO: Implement real stats calculation
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30); // 30 days ago
    const endDate = new Date();

    // Generate sample daily stats for the last 7 days
    const daily_stats = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      daily_stats.push({
        date: date.toISOString().split('T')[0], // YYYY-MM-DD format
        total_fees: 0,
        total_tax: 0,
        total_sales_gross: 0,
        products_sold: 0,
        attendees_registered: 0,
        total_refunded: 0,
        orders_created: 0
      });
    }

    return {
      daily_stats,
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
      check_in_stats: {
        total_checked_in_attendees: 0,
        total_attendees: 0
      },
      total_products_sold: 0,
      total_attendees_registered: 0,
      total_product_sold_percentage_change: 0,
      total_orders: 0,
      total_orders_percentage_change: 0,
      total_gross_sales: 0,
      total_gross_sales_percentage_change: 0,
      total_tax: 0,
      total_fees: 0,
      total_views: 0,
      total_refunded: 0
    };
  }

  private generateSlug(title: string): string {
    const baseSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 50);

    return `${baseSlug}-${Date.now()}`;
  }
}

