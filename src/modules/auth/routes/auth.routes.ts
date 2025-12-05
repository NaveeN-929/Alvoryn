import { Router } from 'express';
import { login, register, logout, forgotPassword, resetPassword, refresh, me } from '../controllers/auth.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';

const router = Router();

// Public auth routes
router.post('/login', login);
router.post('/register', register);
router.post('/logout', logout);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password/:reset_token', resetPassword);
router.post('/refresh', refresh);

// Protected routes
router.get('/me', authMiddleware, me);

export const authRoutes = router;
