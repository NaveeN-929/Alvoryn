import { Request, Response } from 'express';
import { UserService } from '../services/user.service';
import { asyncHandler } from '../../../utils/async-handler';

const userService = new UserService();

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
    const accountId = req.query.account_id ? Number(req.query.account_id) : undefined;
    const users = await userService.list(accountId);
    res.json({
        status: 'success',
        data: users.map(user => userService.sanitizeUser(user))
    });
});

export const getUser = asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.findById(Number(req.params.id));

    if (!user) {
        return res.status(404).json({
            status: 'error',
            message: 'User not found'
        });
    }

    res.json({
        status: 'success',
        data: userService.sanitizeUser(user)
    });
});

export const createUser = asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.create(req.body);
    res.status(201).json({
        status: 'success',
        data: userService.sanitizeUser(user)
    });
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.update(Number(req.params.id), req.body);
    res.json({
        status: 'success',
        data: userService.sanitizeUser(user)
    });
});

export const deleteUser = asyncHandler(async (req: Request, res: Response) => {
    const deleted = await userService.delete(Number(req.params.id));

    if (!deleted) {
        return res.status(404).json({
            status: 'error',
            message: 'User not found'
        });
    }

    res.json({
        status: 'success',
        message: 'User deleted successfully'
    });
});
