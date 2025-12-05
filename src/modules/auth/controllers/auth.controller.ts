import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { asyncHandler } from '../../../utils/async-handler';

const authService = new AuthService();

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.login(req.body);
  // Return format expected by frontend (matching Laravel structure)
  res.json({
    token: result.token,
    token_type: 'Bearer',
    expires_in: result.expires_in,
    user: result.user,
    accounts: result.user.account ? [result.user.account] : []
  });
});

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.register(req.body);
  res.status(201).json({
    status: 'success',
    data: result
  });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  // With JWT, logout is handled client-side by removing the token
  // You might want to implement token blacklisting here
  res.json({
    status: 'success',
    message: 'Logged out successfully'
  });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  await authService.forgotPassword(req.body);
  res.json({
    status: 'success',
    message: 'If the email exists, a reset link has been sent'
  });
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const { reset_token } = req.params;
  const success = await authService.resetPassword(reset_token, req.body);

  if (!success) {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid or expired reset token'
    });
  }

  res.json({
    status: 'success',
    message: 'Password reset successfully'
  });
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  // Extract token from Authorization header
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({
      status: 'error',
      message: 'No token provided'
    });
  }

  const user = await authService.validateToken(token);

  if (!user) {
    return res.status(401).json({
      status: 'error',
      message: 'Invalid token'
    });
  }

  // Generate new token
  const newToken = authService.generateToken(user);

  res.json({
    status: 'success',
    data: {
      user: authService.sanitizeUser(user),
      token: newToken,
      expires_in: authService.getTokenExpiresIn()
    }
  });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = (req as any).user;

  if (!user) {
    return res.status(401).json({
      status: 'error',
      message: 'Not authenticated'
    });
  }

  res.json(authService.sanitizeUser(user));
});

