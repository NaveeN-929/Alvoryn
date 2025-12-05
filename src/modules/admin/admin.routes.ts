import { Router } from 'express';
import { AdminService } from './admin.service';
import { postgresDataSource } from '../../infrastructure/database/postgres/data-source';
import { AdminLog, SystemSetting, UserRole, UserPermission } from './entities/admin.entity';
import { UserEntity } from '../users/entities/user.entity';
import { EventEntity } from '../events/entities/event.entity';
import { OrderEntity } from '../orders/entities/order.entity';

const router = Router();

// Get repositories
const adminLogRepository = postgresDataSource.getRepository(AdminLog);
const systemSettingRepository = postgresDataSource.getRepository(SystemSetting);
const userRoleRepository = postgresDataSource.getRepository(UserRole);
const userPermissionRepository = postgresDataSource.getRepository(UserPermission);
const userRepository = postgresDataSource.getRepository(UserEntity);
const eventRepository = postgresDataSource.getRepository(EventEntity);
const orderRepository = postgresDataSource.getRepository(OrderEntity);

const adminService = new AdminService(
  adminLogRepository,
  systemSettingRepository,
  userRoleRepository,
  userPermissionRepository,
  userRepository,
  eventRepository,
  orderRepository
);

// Dashboard Routes
router.get('/dashboard/stats', async (req, res, next) => {
  try {
    const stats = await adminService.getDashboardStats();
    const result = { success: true, data: stats };
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get('/system/health', async (req, res, next) => {
  try {
    const health = await adminService.getSystemHealth();
    const result = { success: true, data: health };
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// Admin Logs Routes
router.get('/logs', async (req, res, next) => {
  try {
    const logResult = await adminService.getAdminLogs(
      req.query.page ? parseInt(req.query.page as string) : 1,
      req.query.limit ? parseInt(req.query.limit as string) : 50,
      req.query.action_type as any,
      req.query.user_id ? parseInt(req.query.user_id as string) : undefined,
      req.query.event_id ? parseInt(req.query.event_id as string) : undefined,
      req.query.start_date ? new Date(req.query.start_date as string) : undefined,
      req.query.end_date ? new Date(req.query.end_date as string) : undefined
    );
    const result = {
      success: true,
      data: logResult.logs,
      meta: {
        total: logResult.total,
        page: req.query.page ? parseInt(req.query.page as string) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 50
      }
    };
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// System Settings Routes
router.get('/settings', async (req, res, next) => {
  try {
    const settings = await adminService.getAllSettings(
      req.query.category as string,
      req.query.is_public ? req.query.is_public === 'true' : undefined
    );
    const result = { success: true, data: settings };
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.get('/settings/:key', async (req, res, next) => {
  try {
    const setting = await adminService.getSetting(req.params.key);
    const result = { success: true, data: setting };
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/settings', async (req, res, next) => {
  try {
    const result = await adminService.createOrUpdateSetting(req.body, 1); // TODO: Get actual admin user ID
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

router.delete('/settings/:key', async (req, res, next) => {
  try {
    await adminService.deleteSetting(req.params.key, 1); // TODO: Get actual admin user ID
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

// User Management Routes
router.get('/users', async (req, res, next) => {
  try {
    const result = await adminService.getUsersWithStats(
      parseInt(req.query.page as string) || 1,
      parseInt(req.query.limit as string) || 20,
      req.query.search as string
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/users/:userId/suspend', async (req, res, next) => {
  try {
    await adminService.suspendUser(parseInt(req.params.userId), 1, req.body.reason); // TODO: Get actual admin user ID
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.post('/users/:userId/activate', async (req, res, next) => {
  try {
    await adminService.activateUser(parseInt(req.params.userId), 1); // TODO: Get actual admin user ID
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.post('/users/bulk-update', async (req, res, next) => {
  try {
    await adminService.bulkUpdateUserStatus(req.body.userIds, req.body.status, 1); // TODO: Get actual admin user ID
    const result = { updated: req.body.userIds.length };
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// Roles & Permissions Routes
router.get('/roles', async (req, res, next) => {
  try {
    const result = await adminService.getAllRoles();
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/roles', async (req, res, next) => {
  try {
    const result = await adminService.createRole(req.body);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

router.put('/roles/:id', async (req, res, next) => {
  try {
    const result = await adminService.updateRole(
      parseInt(req.params.id),
      req.body
    );
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

router.delete('/roles/:id', async (req, res, next) => {
  try {
    await adminService.deleteRole(parseInt(req.params.id));
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

router.post('/users/:userId/assign-role', async (req, res, next) => {
  try {
    await adminService.assignRoleToUser(
      parseInt(req.params.userId),
      req.body.roleId,
      1 // TODO: Get actual admin user ID
    );
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

// Data Export Routes
router.post('/export', async (req, res, next) => {
  try {
    const result = await adminService.exportData(req.body.type, req.body.filters, 1); // TODO: Get actual admin user ID
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

// Reference Data Routes
router.get('/action-types', async (req, res, next) => {
  try {
    const result = ['create', 'update', 'delete', 'view', 'suspend', 'activate']; // TODO: Implement getActionTypes method
    res.json(result);
  } catch (error) {
    next(error);
  }
});

export default router;