import { Repository } from 'typeorm';
import { z } from 'zod';
import { AccountEntity } from '../entities/account.entity';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { HttpError } from '../../../utils/http-error';

const createAccountSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/i, 'Slug must be URL friendly'),
  timezone: z.string().default('UTC')
});

export type CreateAccountInput = z.infer<typeof createAccountSchema>;

export class AccountService {
  private readonly repository: Repository<AccountEntity>;

  constructor() {
    this.repository = postgresDataSource.getRepository(AccountEntity);
  }

  async list(): Promise<AccountEntity[]> {
    return this.repository.find({ order: { id: 'ASC' } });
  }

  async create(payload: CreateAccountInput): Promise<AccountEntity> {
    const data = createAccountSchema.parse(payload);

    const existing = await this.repository.findOne({ where: { slug: data.slug } });
    if (existing) {
      throw new HttpError(409, 'Account slug already in use');
    }

    const account = this.repository.create(data);
    return this.repository.save(account);
  }
}


