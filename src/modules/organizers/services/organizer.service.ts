import { Repository } from 'typeorm';
import { z } from 'zod';
import { OrganizerEntity, OrganizerStatus } from '../entities/organizer.entity';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { HttpError } from '../../../utils/http-error';

const createOrganizerSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  website: z.string().url().optional().or(z.literal('')),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().max(255).optional(),
  facebook: z.string().optional(),
  twitter: z.string().optional(),
  instagram: z.string().optional(),
  linkedin: z.string().optional(),
  timezone: z.string().default('UTC'),
  currency: z.string().default('USD'),
  account_id: z.number().nullable(),
  created_by: z.number()
});

const updateOrganizerSchema = createOrganizerSchema.partial().omit({
  account_id: true,
  created_by: true
}).extend({
  slug: z.string().optional()
});

export type CreateOrganizerInput = z.infer<typeof createOrganizerSchema>;
export type UpdateOrganizerInput = z.infer<typeof updateOrganizerSchema>;

export class OrganizerService {
  private readonly repository: Repository<OrganizerEntity>;

  constructor() {
    this.repository = postgresDataSource.getRepository(OrganizerEntity);
  }

  async findById(id: number): Promise<OrganizerEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['account', 'creator']
    });
  }

  async findBySlug(slug: string): Promise<OrganizerEntity | null> {
    return this.repository.findOne({
      where: { slug },
      relations: ['account', 'creator']
    });
  }

  async list(accountId?: number, status?: OrganizerStatus): Promise<OrganizerEntity[]> {
    const where: any = {};

    if (accountId) {
      where.account_id = accountId;
    }

    if (status) {
      where.status = status;
    }

    return this.repository.find({
      where,
      relations: ['account', 'creator'],
      order: { created_at: 'DESC' }
    });
  }

  async create(payload: CreateOrganizerInput): Promise<OrganizerEntity> {
    const data = createOrganizerSchema.parse(payload);
    const slug = this.generateSlug(data.name);

    // Check if slug already exists
    const existing = await this.findBySlug(slug);
    if (existing) {
      throw new HttpError(409, 'Organizer with similar name already exists');
    }

    const {
      timezone, currency,
      facebook, twitter, instagram, linkedin,
      account_id,
      ...restData
    } = data;

    const organizer = this.repository.create({
      ...restData,
      account_id: account_id as any,
      slug,
      status: OrganizerStatus.ACTIVE,
      settings: { timezone, currency },
      social_links: { facebook, twitter, instagram, linkedin }
    });

    return this.repository.save(organizer);
  }

  async update(id: number, payload: UpdateOrganizerInput): Promise<OrganizerEntity> {
    const data = updateOrganizerSchema.parse(payload);

    const organizer = await this.findById(id);
    if (!organizer) {
      throw new HttpError(404, 'Organizer not found');
    }

    // Update slug if name changes
    // Update slug if name changes
    if (data.name && data.name !== organizer.name) {
      const newSlug = this.generateSlug(data.name);
      const existing = await this.findBySlug(newSlug);
      if (existing && existing.id !== id) {
        throw new HttpError(409, 'Organizer with similar name already exists');
      }
      data.slug = newSlug;
    }

    const {
      timezone, currency,
      facebook, twitter, instagram, linkedin,
      ...restData
    } = data;

    // Update settings if any relevant fields provided
    if (timezone || currency) {
      organizer.settings = { ...organizer.settings, ...(timezone && { timezone }), ...(currency && { currency }) };
    }

    // Update social_links if any relevant fields provided
    if (facebook || twitter || instagram || linkedin) {
      organizer.social_links = {
        ...organizer.social_links,
        ...(facebook !== undefined && { facebook }),
        ...(twitter !== undefined && { twitter }),
        ...(instagram !== undefined && { instagram }),
        ...(linkedin !== undefined && { linkedin })
      };
    }

    Object.assign(organizer, restData);
    return this.repository.save(organizer);
  }

  async updateStatus(id: number, status: OrganizerStatus): Promise<OrganizerEntity> {
    const organizer = await this.findById(id);
    if (!organizer) {
      throw new HttpError(404, 'Organizer not found');
    }

    organizer.status = status;
    return this.repository.save(organizer);
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.repository.delete(id);
    return result.affected !== 0;
  }

  async getStats(id: number): Promise<any> {
    const organizer = await this.findById(id);
    if (!organizer) {
      throw new HttpError(404, 'Organizer not found');
    }

    // TODO: Implement stats calculation
    // This would include event count, total sales, attendees, etc.
    return {
      total_events: 0,
      active_events: 0,
      total_sales: 0,
      total_attendees: 0,
      this_month_sales: 0,
      this_month_attendees: 0
    };
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 50);
  }
}

