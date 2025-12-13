import { Router } from 'express';
import { AdminService } from '../services/admin.service';
import { AdminController } from '../controllers/admin.controller';
import { postgresDataSource } from '../../../infrastructure/database/postgres/data-source';
import { AdminLog, SystemSetting, AdminUserRole, UserPermission } from '../entities/admin.entity';
import { UserEntity } from '../../users/entities/user.entity';
import { EventEntity } from '../../events/entities/event.entity';
import { OrderEntity } from '../../orders/entities/order.entity';

const router = Router();

// Get repositories
const adminLogRepository = postgresDataSource.getRepository(AdminLog);
const systemSettingRepository = postgresDataSource.getRepository(SystemSetting);
const userRoleRepository = postgresDataSource.getRepository(AdminUserRole);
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

const adminController = new AdminController(adminService);

// Dashboard Routes
router.get('/dashboard/stats', adminController.getDashboardStats);
router.get('/system/health', adminController.getSystemHealth);

// Admin Logs Routes
router.get('/logs', adminController.getAdminLogs);

// System Settings Routes
router.get('/settings', adminController.getAllSettings);
router.get('/settings/:key', adminController.getSetting);
router.post('/settings', adminController.createOrUpdateSetting);
router.delete('/settings/:key', adminController.deleteSetting);

// User Management Routes
router.get('/users', adminController.getUsers);
router.post('/users/:userId/suspend', adminController.suspendUser);
router.post('/users/:userId/activate', adminController.activateUser);
router.post('/users/bulk-update', adminController.bulkUpdateUserStatus);

// Roles & Permissions Routes
router.get('/roles', adminController.getAllRoles);
router.post('/roles', adminController.createRole);
router.put('/roles/:id', adminController.updateRole);
router.delete('/roles/:id', adminController.deleteRole);
router.post('/users/:userId/assign-role', adminController.assignRoleToUser);

// Data Export Routes
router.post('/export', adminController.exportData);

// Reference Data Routes
router.get('/action-types', adminController.getActionTypes);

export default router;