import { Request, Response } from 'express';
import { UserService } from '../services/user.service';
import { asyncHandler } from '../../../utils/async-handler';
import { AuthenticatedRequest } from '../../../middlewares/auth.middleware';

const userService = new UserService();

export const getMe = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = await userService.findById(req.user!.id);

  if (!user) {
    return res.status(404).json({
      status: 'error',
      message: 'User not found'
    });
  }

  res.json({
    status: 'success',
    data: {
      user: userService.sanitizeUser(user)
    }
  });
});

export const updateMe = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = await userService.update(req.user!.id, req.body);

  res.json({
    status: 'success',
    data: {
      user: userService.sanitizeUser(user)
    }
  });
});

export const listUsers = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const users = await userService.list(req.user?.account_id);

  res.json({
    status: 'success',
    data: {
      users: users.map(user => userService.sanitizeUser(user))
    }
  });
});

export const getUser = asyncHandler(async (req: Request, res: Response) => {
  const { user_id } = req.params;
  const user = await userService.findById(parseInt(user_id));

  if (!user) {
    return res.status(404).json({
      status: 'error',
      message: 'User not found'
    });
  }

  res.json({
    status: 'success',
    data: {
      user: userService.sanitizeUser(user)
    }
  });
});

export const createUser = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  // Use the current user's account_id if not provided
  const userData = {
    ...req.body,
    account_id: req.body.account_id || req.user?.account_id
  };

  const user = await userService.create(userData);

  res.status(201).json({
    status: 'success',
    data: {
      user: userService.sanitizeUser(user)
    }
  });
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
  const { user_id } = req.params;
  const user = await userService.update(parseInt(user_id), req.body);

  res.json({
    status: 'success',
    data: {
      user: userService.sanitizeUser(user)
    }
  });
});

export const deleteUser = asyncHandler(async (req: Request, res: Response) => {
  const { user_id } = req.params;
  const success = await userService.delete(parseInt(user_id));

  if (!success) {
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

