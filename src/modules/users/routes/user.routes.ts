import { Router } from 'express';
import { listUsers, getUser, createUser, updateUser, deleteUser } from '../controllers/user.controller';
import { authMiddleware } from '../../../middlewares/auth.middleware';

const router = Router();

// All user routes require authentication
router.use(authMiddleware);

router.get('/', listUsers);
router.get('/:id', getUser);
router.post('/', createUser);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);

export const userRoutes = router;
