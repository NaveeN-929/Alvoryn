import { Repository } from 'typeorm';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { UserEntity, UserRole, UserStatus } from '../entities/user.entity';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { HttpError } from '../../../utils/http-error';
import { env } from '../../../config/env';

const createUserSchema = z.object({
  first_name: z.string().min(1).max(255),
  last_name: z.string().min(1).max(255),
  email: z.string().email().max(255),
  password: z.string().min(8).max(255),
  role: z.nativeEnum(UserRole).default(UserRole.USER),
  account_id: z.number().optional(),
  timezone: z.string().optional()
});

const updateUserSchema = createUserSchema.partial();

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

export class UserService {
  private readonly repository: Repository<UserEntity>;

  constructor() {
    this.repository = postgresDataSource.getRepository(UserEntity);
  }

  async findById(id: number): Promise<UserEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['account']
    });
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    return this.repository.findOne({
      where: { email: email.toLowerCase() },
      relations: ['account']
    });
  }

  async findByResetToken(token: string): Promise<UserEntity | null> {
    return this.repository.findOne({
      where: {
        reset_password_token: token
        // TODO: Add expiration check in application logic
      }
    });
  }

  async findByInvitationToken(token: string): Promise<UserEntity | null> {
    return this.repository.findOne({
      where: {
        invitation_token: token
        // TODO: Add expiration check in application logic
      }
    });
  }

  async list(accountId?: number): Promise<UserEntity[]> {
    const where = accountId ? { account_id: accountId } : {};
    return this.repository.find({
      where,
      relations: ['account'],
      order: { created_at: 'DESC' }
    });
  }

  async create(payload: CreateUserInput): Promise<UserEntity> {
    const data = createUserSchema.parse(payload);

    // Check if email already exists
    const existing = await this.findByEmail(data.email);
    if (existing) {
      throw new HttpError(409, 'Email already in use');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(data.password, env.bcryptRounds);

    const user = this.repository.create({
      ...data,
      email: data.email.toLowerCase(),
      password: hashedPassword,
      status: UserStatus.ACTIVE // For now, activate immediately
    });

    return this.repository.save(user);
  }

  async update(id: number, payload: UpdateUserInput): Promise<UserEntity> {
    const data = updateUserSchema.parse(payload);

    const user = await this.findById(id);
    if (!user) {
      throw new HttpError(404, 'User not found');
    }

    // Check email uniqueness if email is being updated
    if (data.email && data.email !== user.email) {
      const existing = await this.findByEmail(data.email);
      if (existing) {
        throw new HttpError(409, 'Email already in use');
      }
      data.email = data.email.toLowerCase();
    }

    // Hash password if provided
    if (data.password) {
      data.password = await bcrypt.hash(data.password, env.bcryptRounds);
    }

    Object.assign(user, data);
    return this.repository.save(user);
  }

  async verifyPassword(user: UserEntity, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.password);
  }

  async generateResetToken(email: string): Promise<UserEntity | null> {
    const user = await this.findByEmail(email);
    if (!user) {
      return null;
    }

    const resetToken = Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15);
    const expiresAt = new Date(Date.now() + 3600000); // 1 hour

    user.reset_password_token = resetToken;
    user.reset_password_expires_at = expiresAt;

    return this.repository.save(user);
  }

  async resetPassword(token: string, newPassword: string): Promise<UserEntity | null> {
    const user = await this.findByResetToken(token);
    if (!user) {
      return null;
    }

    const hashedPassword = await bcrypt.hash(newPassword, env.bcryptRounds);

    user.password = hashedPassword;
    user.reset_password_token = undefined;
    user.reset_password_expires_at = undefined;

    return this.repository.save(user);
  }

  async markEmailAsVerified(id: number): Promise<UserEntity | null> {
    const user = await this.findById(id);
    if (!user) {
      return null;
    }

    user.email_verified_at = new Date();
    user.status = UserStatus.ACTIVE;

    return this.repository.save(user);
  }

  async updateLastLogin(id: number): Promise<void> {
    await this.repository.update(id, { last_login_at: new Date() });
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.repository.delete(id);
    return result.affected !== 0;
  }

  sanitizeUser(user: UserEntity): Partial<UserEntity> {
    const { password, reset_password_token, reset_password_expires_at, remember_token, ...sanitized } = user;
    return sanitized;
  }
}

