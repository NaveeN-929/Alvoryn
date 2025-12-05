import { Router } from 'express';
import { getMe, updateMe, listUsers, getUser, createUser, updateUser, deleteUser } from '../controllers/user.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';

const router = Router();

// Protected user routes - require authentication
router.use(authMiddleware);

router.get('/me', getMe);
router.put('/me', updateMe);
router.get('/', listUsers);
router.post('/', createUser);
router.get('/:user_id', getUser);
router.put('/:user_id', updateUser);
router.delete('/:user_id', deleteUser);

export const userRoutes = router;
