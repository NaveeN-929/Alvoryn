import { Request, Response, NextFunction } from 'express';
import { AdminService } from '../services/admin.service';
import { AdminActionType } from '../entities/admin.entity';

export class AdminController {
    constructor(private readonly adminService: AdminService) { }

    // Dashboard Routes
    getDashboardStats = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const stats = await this.adminService.getDashboardStats();
            const result = { success: true, data: stats };
            res.json(result);
        } catch (error) {
            next(error);
        }
    };

    getSystemHealth = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const health = await this.adminService.getSystemHealth();
            const result = { success: true, data: health };
            res.json(result);
        } catch (error) {
            next(error);
        }
    };

    // Admin Logs Routes
    getAdminLogs = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const logResult = await this.adminService.getAdminLogs(
                req.query.page ? parseInt(req.query.page as string) : 1,
                req.query.limit ? parseInt(req.query.limit as string) : 50,
                req.query.action_type as AdminActionType,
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
    };

    // System Settings Routes
    getAllSettings = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const settings = await this.adminService.getAllSettings(
                req.query.category as string,
                req.query.is_public ? req.query.is_public === 'true' : undefined
            );
            const result = { success: true, data: settings };
            res.json(result);
        } catch (error) {
            next(error);
        }
    };

    getSetting = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const setting = await this.adminService.getSetting(req.params.key);
            const result = { success: true, data: setting };
            res.json(result);
        } catch (error) {
            next(error);
        }
    };

    createOrUpdateSetting = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.adminService.createOrUpdateSetting(req.body, (req as any).user?.id || 1);
            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    };

    deleteSetting = async (req: Request, res: Response, next: NextFunction) => {
        try {
            await this.adminService.deleteSetting(req.params.key, (req as any).user?.id || 1);
            res.json({ success: true });
        } catch (error) {
            next(error);
        }
    };

    // User Management Routes
    getUsers = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.adminService.getUsersWithStats(
                parseInt(req.query.page as string) || 1,
                parseInt(req.query.limit as string) || 20,
                req.query.search as string
            );
            res.json(result);
        } catch (error) {
            next(error);
        }
    };

    suspendUser = async (req: Request, res: Response, next: NextFunction) => {
        try {
            await this.adminService.suspendUser(parseInt(req.params.userId), (req as any).user?.id || 1, req.body.reason);
            res.json({ success: true });
        } catch (error) {
            next(error);
        }
    };

    activateUser = async (req: Request, res: Response, next: NextFunction) => {
        try {
            await this.adminService.activateUser(parseInt(req.params.userId), (req as any).user?.id || 1);
            res.json({ success: true });
        } catch (error) {
            next(error);
        }
    };

    bulkUpdateUserStatus = async (req: Request, res: Response, next: NextFunction) => {
        try {
            await this.adminService.bulkUpdateUserStatus(req.body.userIds, req.body.status, (req as any).user?.id || 1);
            const result = { updated: req.body.userIds.length };
            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    };

    // Roles & Permissions Routes
    getAllRoles = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.adminService.getAllRoles();
            res.json(result);
        } catch (error) {
            next(error);
        }
    };

    createRole = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.adminService.createRole(req.body);
            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    };

    updateRole = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.adminService.updateRole(
                parseInt(req.params.id),
                req.body
            );
            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    };

    deleteRole = async (req: Request, res: Response, next: NextFunction) => {
        try {
            await this.adminService.deleteRole(parseInt(req.params.id));
            res.json({ success: true });
        } catch (error) {
            next(error);
        }
    };

    assignRoleToUser = async (req: Request, res: Response, next: NextFunction) => {
        try {
            await this.adminService.assignRoleToUser(
                parseInt(req.params.userId),
                req.body.roleId,
                (req as any).user?.id || 1
            );
            res.json({ success: true });
        } catch (error) {
            next(error);
        }
    };

    // Data Export Routes
    exportData = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.adminService.exportData(req.body.type, req.body.filters, (req as any).user?.id || 1);
            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    };

    // Reference Data Routes
    getActionTypes = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = Object.values(AdminActionType);
            res.json(result);
        } catch (error) {
            next(error);
        }
    };
}
