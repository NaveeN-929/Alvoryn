import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { UserService } from '../../users/services/user.service';
import { UserEntity, UserStatus, UserRole } from '../../users/entities/user.entity';
import { AccountService } from '../../accounts/services/account.service';
import { HttpError } from '../../../utils/http-error';
import { env } from '../../../config/env';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

const registerSchema = z.object({
  first_name: z.string().min(1).max(255),
  last_name: z.string().min(1).max(255),
  email: z.string().email().max(255),
  password: z.string().min(8).max(255),
  organization_name: z.string().min(1).max(255).optional(),
  timezone: z.string().default('UTC')
});

const forgotPasswordSchema = z.object({
  email: z.string().email()
});

const resetPasswordSchema = z.object({
  password: z.string().min(8).max(255),
  password_confirmation: z.string()
}).refine(data => data.password === data.password_confirmation, {
  message: "Passwords don't match",
  path: ["password_confirmation"]
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export interface AuthResponse {
  user: Partial<UserEntity>;
  token: string;
  expires_in: number;
}

export class AuthService {
  private userService: UserService;
  private accountService: AccountService;

  constructor() {
    this.userService = new UserService();
    this.accountService = new AccountService();
  }

  async login(payload: LoginInput): Promise<AuthResponse> {
    const data = loginSchema.parse(payload);

    const user = await this.userService.findByEmail(data.email);
    if (!user) {
      throw new HttpError(401, 'Invalid credentials');
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new HttpError(401, 'Account is not active');
    }

    const isValidPassword = await this.userService.verifyPassword(user, data.password);
    if (!isValidPassword) {
      throw new HttpError(401, 'Invalid credentials');
    }

    // Update last login
    await this.userService.updateLastLogin(user.id);

    const token = this.generateToken(user);

    return {
      user: this.sanitizeUser(user),
      token,
      expires_in: this.getTokenExpiresIn()
    };
  }

  async register(payload: RegisterInput): Promise<AuthResponse> {
    const data = registerSchema.parse(payload);

    // Create account if organization_name is provided
    let accountId: number | undefined;
    if (data.organization_name) {
      const accountSlug = this.generateSlug(data.organization_name);
      const account = await this.accountService.create({
        name: data.organization_name,
        slug: accountSlug,
        timezone: data.timezone
      });
      accountId = account.id;
    }

    // Create user
    const user = await this.userService.create({
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      password: data.password,
      role: UserRole.USER,
      timezone: data.timezone
    });

    const token = this.generateToken(user);

    return {
      user: this.sanitizeUser(user),
      token,
      expires_in: this.getTokenExpiresIn()
    };
  }

  async forgotPassword(payload: ForgotPasswordInput): Promise<boolean> {
    const data = forgotPasswordSchema.parse(payload);

    const user = await this.userService.generateResetToken(data.email);

    if (user) {
      // TODO: Send reset password email
      console.log(`Reset password token for ${user.email}: ${user.reset_password_token}`);
    }

    // Always return true for security (don't reveal if email exists)
    return true;
  }

  async resetPassword(token: string, payload: ResetPasswordInput): Promise<boolean> {
    const data = resetPasswordSchema.parse(payload);

    const user = await this.userService.resetPassword(token, data.password);

    return !!user;
  }

  async validateToken(token: string): Promise<UserEntity | null> {
    try {
      const decoded = jwt.verify(token, env.jwtSecret) as any;
      const user = await this.userService.findById(decoded.userId);

      if (!user || user.status !== UserStatus.ACTIVE) {
        return null;
      }

      return user;
    } catch (error) {
      return null;
    }
  }

  generateToken(user: UserEntity): string {
    const payload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      accountId: user.account_id
    };

    return jwt.sign(payload, env.jwtSecret, {
      expiresIn: env.jwtExpiresIn
    } as jwt.SignOptions);
  }

  getTokenExpiresIn(): number {
    // Convert expires_in string to seconds
    const match = env.jwtExpiresIn.match(/(\d+)([dhms])/);
    if (!match) return 7 * 24 * 60 * 60; // Default 7 days

    const value = parseInt(match[1]);
    const unit = match[2];

    switch (unit) {
      case 's': return value;
      case 'm': return value * 60;
      case 'h': return value * 60 * 60;
      case 'd': return value * 24 * 60 * 60;
      default: return 7 * 24 * 60 * 60;
    }
  }

  sanitizeUser(user: UserEntity): Partial<UserEntity> {
    const { password, reset_password_token, reset_password_expires_at, remember_token, ...sanitized } = user;
    return sanitized;
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 50);
  }
}

