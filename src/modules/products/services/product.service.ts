import { Repository } from 'typeorm';
import { z } from 'zod';
import { ProductEntity, ProductType, ProductVisibility } from '../entities/product.entity';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { HttpError } from '../../../utils/http-error';

const createProductSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  type: z.nativeEnum(ProductType).default(ProductType.TICKET),
  price: z.number().min(0),
  sale_start_price: z.number().min(0).optional(),
  sale_end_price: z.number().min(0).optional(),
  sale_start_date: z.string().datetime().or(z.date()).optional(),
  sale_end_date: z.string().datetime().or(z.date()).optional(),
  max_per_order: z.number().int().positive().optional(),
  min_per_order: z.number().int().positive().default(1).optional(),
  quantity_available: z.number().int().min(0).optional(),
  is_available: z.boolean().default(true),
  is_hidden: z.boolean().default(false),
  is_donation: z.boolean().default(false),
  hide_quantity_sold: z.boolean().default(false),
  show_quantity_remaining: z.boolean().default(false),
  sale_start_date_time: z.string().datetime().or(z.date()).optional(),
  sale_end_date_time: z.string().datetime().or(z.date()).optional(),
  description_short: z.string().optional(),
  visibility: z.nativeEnum(ProductVisibility).default(ProductVisibility.PUBLIC),
  sort_order: z.number().int().min(0).default(0),
  product_category_id: z.number().optional(),
  event_id: z.number()
});

const updateProductSchema = createProductSchema.partial().omit({
  event_id: true
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export class ProductService {
  private readonly repository: Repository<ProductEntity>;

  constructor() {
    this.repository = postgresDataSource.getRepository(ProductEntity);
  }

  async findById(id: number): Promise<ProductEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['event', 'category']
    });
  }

  async list(eventId: number, includeHidden: boolean = false): Promise<ProductEntity[]> {
    const where: any = { event_id: eventId };

    if (!includeHidden) {
      where.is_hidden = false;
    }

    return this.repository.find({
      where,
      relations: ['event', 'category'],
      order: { sort_order: 'ASC', title: 'ASC' }
    });
  }

  async getPublicProducts(eventId: number): Promise<ProductEntity[]> {
    return this.repository.find({
      where: {
        event_id: eventId,
        is_hidden: false,
        visibility: ProductVisibility.PUBLIC,
        is_available: true
      },
      relations: ['category'],
      order: { sort_order: 'ASC', title: 'ASC' }
    });
  }

  async create(payload: CreateProductInput): Promise<ProductEntity> {
    const data = createProductSchema.parse(payload);

    // Convert string dates to Date objects
    if (data.sale_start_date && typeof data.sale_start_date === 'string') {
      data.sale_start_date = new Date(data.sale_start_date);
    }
    if (data.sale_end_date && typeof data.sale_end_date === 'string') {
      data.sale_end_date = new Date(data.sale_end_date);
    }
    if (data.sale_start_date_time && typeof data.sale_start_date_time === 'string') {
      data.sale_start_date_time = new Date(data.sale_start_date_time);
    }
    if (data.sale_end_date_time && typeof data.sale_end_date_time === 'string') {
      data.sale_end_date_time = new Date(data.sale_end_date_time);
    }

    // Validate sale dates
    if (data.sale_start_date && data.sale_end_date && data.sale_start_date >= data.sale_end_date) {
      throw new HttpError(400, 'Sale end date must be after sale start date');
    }

    const product = this.repository.create(data);
    return this.repository.save(product);
  }

  async update(id: number, payload: UpdateProductInput): Promise<ProductEntity> {
    const data = updateProductSchema.parse(payload);

    const product = await this.findById(id);
    if (!product) {
      throw new HttpError(404, 'Product not found');
    }

    // Convert string dates to Date objects
    if (data.sale_start_date && typeof data.sale_start_date === 'string') {
      data.sale_start_date = new Date(data.sale_start_date);
    }
    if (data.sale_end_date && typeof data.sale_end_date === 'string') {
      data.sale_end_date = new Date(data.sale_end_date);
    }
    if (data.sale_start_date_time && typeof data.sale_start_date_time === 'string') {
      data.sale_start_date_time = new Date(data.sale_start_date_time);
    }
    if (data.sale_end_date_time && typeof data.sale_end_date_time === 'string') {
      data.sale_end_date_time = new Date(data.sale_end_date_time);
    }

    Object.assign(product, data);
    return this.repository.save(product);
  }

  async updateSortOrder(eventId: number, sortData: Array<{ id: number, sort_order: number }>): Promise<boolean> {
    const queryRunner = this.repository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      for (const item of sortData) {
        await queryRunner.manager.update(ProductEntity,
          { id: item.id, event_id: eventId },
          { sort_order: item.sort_order }
        );
      }

      await queryRunner.commitTransaction();
      return true;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.repository.delete(id);
    return result.affected !== 0;
  }

  async incrementSoldQuantity(id: number, quantity: number): Promise<ProductEntity> {
    const product = await this.findById(id);
    if (!product) {
      throw new HttpError(404, 'Product not found');
    }

    product.quantity_sold += quantity;
    return this.repository.save(product);
  }

  async decrementSoldQuantity(id: number, quantity: number): Promise<ProductEntity> {
    const product = await this.findById(id);
    if (!product) {
      throw new HttpError(404, 'Product not found');
    }

    product.quantity_sold = Math.max(0, product.quantity_sold - quantity);
    return this.repository.save(product);
  }
}

