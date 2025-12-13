
import { Repository, Between } from 'typeorm';
import { AdminLog, AdminActionType, SystemSetting, AdminUserRole, UserPermission } from '../entities/admin.entity';
import { UserEntity } from '../../users/entities/user.entity';
import { EventEntity } from '../../events/entities/event.entity';
import { OrderEntity } from '../../orders/entities/order.entity';

export interface CreateAdminLogDto {
  action_type: AdminActionType;
  description: string;
  resource_type?: string;
  resource_id?: number;
  old_values?: Record<string, any>;
  new_values?: Record<string, any>;
  admin_user_id: number;
  affected_user_id?: number;
  event_id?: number;
  ip_address?: string;
  user_agent?: string;
}

export interface SystemSettingDto {
  key: string;
  value: string;
  description?: string;
  type?: string;
  is_public?: boolean;
  category?: string;
}

export interface UserRoleDto {
  name: string;
  description?: string;
  permissions: string[];
  is_active?: boolean;
}

export interface DashboardStats {
  users: {
    total: number;
    active: number;
    new_this_month: number;
  };
  events: {
    total: number;
    published: number;
    this_month: number;
  };
  orders: {
    total: number;
    total_revenue: number;
    this_month: number;
    this_month_revenue: number;
  };
  recent_activity: AdminLog[];
}

class NotFoundException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundException';
  }
}

class BadRequestException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BadRequestException';
  }
}

export class AdminService {
  constructor(
    private readonly adminLogRepository: Repository<AdminLog>,
    private readonly systemSettingRepository: Repository<SystemSetting>,
    private readonly userRoleRepository: Repository<AdminUserRole>,
    private readonly userPermissionRepository: Repository<UserPermission>,
    private readonly userRepository: Repository<UserEntity>,
    private readonly eventRepository: Repository<EventEntity>,
    private readonly orderRepository: Repository<OrderEntity>,
  ) { }

  // Admin Logging
  async logAction(data: CreateAdminLogDto): Promise<AdminLog> {
    const log = this.adminLogRepository.create(data);
    return await this.adminLogRepository.save(log);
  }

  async getAdminLogs(
    page: number = 1,
    limit: number = 50,
    actionType?: AdminActionType,
    userId?: number,
    eventId?: number,
    startDate?: Date,
    endDate?: Date
  ): Promise<{ logs: AdminLog[]; total: number }> {
    const where: any = {};

    if (actionType) where.action_type = actionType;
    if (userId) where.admin_user_id = userId;
    if (eventId) where.event_id = eventId;
    if (startDate && endDate) where.created_at = Between(startDate, endDate);

    const [logs, total] = await this.adminLogRepository.findAndCount({
      where,
      relations: ['admin_user', 'affected_user', 'event'],
      order: { created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit
    });

    return { logs, total };
  }

  // System Settings
  async createOrUpdateSetting(data: SystemSettingDto, updatedBy: number): Promise<SystemSetting> {
    let setting = await this.systemSettingRepository.findOne({ where: { key: data.key } });

    const oldValue = setting?.value;

    if (setting) {
      Object.assign(setting, { ...data, updated_by: updatedBy });
    } else {
      setting = this.systemSettingRepository.create({ ...data, updated_by: updatedBy });
    }

    const savedSetting = await this.systemSettingRepository.save(setting);

    // Log the action
    await this.logAction({
      action_type: AdminActionType.SYSTEM_SETTING_UPDATED,
      description: `System setting '${data.key}' ${oldValue ? 'updated' : 'created'}`,
      resource_type: 'system_setting',
      resource_id: savedSetting.id,
      old_values: oldValue ? { value: oldValue } : undefined,
      new_values: { value: data.value },
      admin_user_id: updatedBy
    });

    return savedSetting;
  }

  async getSetting(key: string): Promise<SystemSetting | null> {
    return await this.systemSettingRepository.findOne({ where: { key } });
  }

  async getAllSettings(category?: string, isPublic?: boolean): Promise<SystemSetting[]> {
    const where: any = {};
    if (category) where.category = category;
    if (isPublic !== undefined) where.is_public = isPublic;

    return await this.systemSettingRepository.find({
      where,
      order: { category: 'ASC', key: 'ASC' }
    });
  }

  async deleteSetting(key: string, adminUserId: number): Promise<void> {
    const setting = await this.systemSettingRepository.findOne({ where: { key } });
    if (!setting) {
      throw new NotFoundException('Setting not found');
    }

    await this.systemSettingRepository.delete({ key });

    await this.logAction({
      action_type: AdminActionType.SYSTEM_SETTING_UPDATED,
      description: `System setting '${key}' deleted`,
      resource_type: 'system_setting',
      resource_id: setting.id,
      old_values: { value: setting.value },
      admin_user_id: adminUserId
    });
  }

  // User Management
  async getUsersWithStats(
    page: number = 1,
    limit: number = 50,
    search?: string,
    status?: string
  ): Promise<{ users: any[]; total: number }> {
    const query = this.userRepository.createQueryBuilder('user')
      .leftJoinAndSelect('user.permissions', 'permissions')
      .leftJoinAndSelect('permissions.role', 'role')
      .leftJoin('user.events', 'events')
      .leftJoin('user.orders', 'orders')
      .addSelect(['COUNT(DISTINCT events.id) as event_count', 'COUNT(DISTINCT orders.id) as order_count'])
      .groupBy('user.id')
      .orderBy('user.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (search) {
      query.andWhere('(user.first_name ILIKE :search OR user.last_name ILIKE :search OR user.email ILIKE :search)',
        { search: `%${search}%` });
    }

    if (status) {
      query.andWhere('user.status = :status', { status });
    }

    const [users, total] = await query.getManyAndCount();

    return { users, total };
  }

  async suspendUser(userId: number, adminUserId: number, reason?: string): Promise<UserEntity> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const oldStatus = user.status;
    user.status = 'suspended' as any;
    const updatedUser = await this.userRepository.save(user);

    await this.logAction({
      action_type: AdminActionType.USER_SUSPENDED,
      description: `User suspended${reason ? `: ${reason}` : ''}`,
      resource_type: 'user',
      resource_id: userId,
      old_values: { status: oldStatus },
      new_values: { status: 'suspended' },
      admin_user_id: adminUserId,
      affected_user_id: userId
    });

    return updatedUser;
  }

  async activateUser(userId: number, adminUserId: number): Promise<UserEntity> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const oldStatus = user.status;
    user.status = 'active' as any;
    const updatedUser = await this.userRepository.save(user);

    await this.logAction({
      action_type: AdminActionType.USER_ACTIVATED,
      description: 'User activated',
      resource_type: 'user',
      resource_id: userId,
      old_values: { status: oldStatus },
      new_values: { status: 'active' },
      admin_user_id: adminUserId,
      affected_user_id: userId
    });

    return updatedUser;
  }

  // Role & Permissions
  async createRole(data: UserRoleDto): Promise<AdminUserRole> {
    const role = this.userRoleRepository.create(data);
    return await this.userRoleRepository.save(role);
  }

  async updateRole(id: number, data: Partial<UserRoleDto>): Promise<AdminUserRole> {
    const role = await this.userRoleRepository.findOne({ where: { id } });
    if (!role) {
      throw new NotFoundException('Role not found');
    }

    Object.assign(role, data);
    return await this.userRoleRepository.save(role);
  }

  async deleteRole(id: number): Promise<void> {
    const role = await this.userRoleRepository.findOne({ where: { id } });
    if (!role) {
      throw new NotFoundException('Role not found');
    }

    if (role.is_system_role) {
      throw new BadRequestException('Cannot delete system role');
    }

    await this.userRoleRepository.delete(id);
  }

  async getAllRoles(): Promise<AdminUserRole[]> {
    return await this.userRoleRepository.find({
      where: { is_active: true },
      order: { name: 'ASC' }
    });
  }

  async assignRoleToUser(userId: number, roleId: number, adminUserId: number): Promise<UserPermission> {
    // Remove existing role assignment
    await this.userPermissionRepository.delete({ user_id: userId });

    const permission = this.userPermissionRepository.create({
      user_id: userId,
      role_id: roleId,
      is_active: true
    });

    const savedPermission = await this.userPermissionRepository.save(permission);

    await this.logAction({
      action_type: AdminActionType.PERMISSION_UPDATED,
      description: 'User role assigned',
      resource_type: 'user_permission',
      resource_id: savedPermission.id,
      admin_user_id: adminUserId,
      affected_user_id: userId
    });

    return savedPermission;
  }

  // Dashboard Stats
  async getDashboardStats(): Promise<DashboardStats> {
    const currentMonth = new Date();
    const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);

    // User stats
    const totalUsers = await this.userRepository.count();
    const activeUsers = await this.userRepository.count({ where: { status: 'active' as any } });
    const newUsersThisMonth = await this.userRepository.count({
      where: { created_at: Between(startOfMonth, new Date()) }
    });

    // Event stats
    const totalEvents = await this.eventRepository.count();
    const publishedEvents = await this.eventRepository.count({ where: { status: 'published' as any } });
    const eventsThisMonth = await this.eventRepository.count({
      where: { created_at: Between(startOfMonth, new Date()) }
    });

    // Order stats
    const totalOrders = await this.orderRepository.count();
    const ordersThisMonth = await this.orderRepository.count({
      where: { created_at: Between(startOfMonth, new Date()) }
    });

    const revenueResult = await this.orderRepository
      .createQueryBuilder('order')
      .select('SUM(order.total_amount)', 'total')
      .where('order.status = :status', { status: 'completed' })
      .getRawOne();

    const monthRevenueResult = await this.orderRepository
      .createQueryBuilder('order')
      .select('SUM(order.total_amount)', 'total')
      .where('order.status = :status', { status: 'completed' })
      .andWhere('order.created_at >= :startDate', { startDate: startOfMonth })
      .getRawOne();

    // Recent activity
    const recentActivity = await this.adminLogRepository.find({
      relations: ['admin_user', 'affected_user'],
      order: { created_at: 'DESC' },
      take: 10
    });

    return {
      users: {
        total: totalUsers,
        active: activeUsers,
        new_this_month: newUsersThisMonth
      },
      events: {
        total: totalEvents,
        published: publishedEvents,
        this_month: eventsThisMonth
      },
      orders: {
        total: totalOrders,
        total_revenue: parseFloat(revenueResult?.total || '0'),
        this_month: ordersThisMonth,
        this_month_revenue: parseFloat(monthRevenueResult?.total || '0')
      },
      recent_activity: recentActivity
    };
  }

  // System Health
  async getSystemHealth(): Promise<any> {
    try {
      // Database connection test
      const dbTest = await this.userRepository.query('SELECT 1');

      // Get system stats
      const stats = {
        database: { status: 'healthy', response_time: Date.now() },
        memory: process.memoryUsage(),
        uptime: process.uptime(),
        version: process.version,
        platform: process.platform,
        environment: process.env.NODE_ENV || 'development'
      };

      return {
        status: 'healthy',
        timestamp: new Date(),
        stats
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        timestamp: new Date(),
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Bulk Operations
  async bulkUpdateUserStatus(userIds: number[], status: string, adminUserId: number): Promise<void> {
    await this.userRepository.update(userIds, { status: status as any });

    await this.logAction({
      action_type: AdminActionType.USER_UPDATED,
      description: `Bulk user status update to ${status}`,
      resource_type: 'user',
      new_values: { status, user_ids: userIds },
      admin_user_id: adminUserId
    });
  }

  async exportData(type: string, filters: any, adminUserId: number): Promise<string> {
    // This would typically generate a file and return a download URL
    await this.logAction({
      action_type: AdminActionType.DATA_EXPORT,
      description: `Data export: ${type}`,
      resource_type: 'export',
      new_values: { type, filters },
      admin_user_id: adminUserId
    });

    return 'export_url'; // Return actual export URL or file path
  }
}