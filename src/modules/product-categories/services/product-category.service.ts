import { Repository } from 'typeorm';
import { z } from 'zod';
import { ProductCategoryEntity } from '../entities/product-category.entity';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { HttpError } from '../../../utils/http-error';

const createProductCategorySchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  sort_order: z.number().int().min(0).default(0),
  event_id: z.number()
});

const updateProductCategorySchema = createProductCategorySchema.partial().omit({
  event_id: true
});

export type CreateProductCategoryInput = z.infer<typeof createProductCategorySchema>;
export type UpdateProductCategoryInput = z.infer<typeof updateProductCategorySchema>;

export class ProductCategoryService {
  private readonly repository: Repository<ProductCategoryEntity>;

  constructor() {
    this.repository = postgresDataSource.getRepository(ProductCategoryEntity);
  }

  async findById(id: number): Promise<ProductCategoryEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['event']
    });
  }

  async list(eventId: number): Promise<ProductCategoryEntity[]> {
    return this.repository.find({
      where: { event_id: eventId },
      relations: ['event'],
      order: { sort_order: 'ASC', name: 'ASC' }
    });
  }

  async create(payload: CreateProductCategoryInput): Promise<ProductCategoryEntity> {
    const data = createProductCategorySchema.parse(payload);

    const category = this.repository.create(data);
    return this.repository.save(category);
  }

  async update(id: number, payload: UpdateProductCategoryInput): Promise<ProductCategoryEntity> {
    const data = updateProductCategorySchema.parse(payload);

    const category = await this.findById(id);
    if (!category) {
      throw new HttpError(404, 'Product category not found');
    }

    Object.assign(category, data);
    return this.repository.save(category);
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.repository.delete(id);
    return result.affected !== 0;
  }
}

