import { Router } from 'express';
import { listAccounts, createAccount } from './accounts.controller';

const router = Router();

router.get('/', listAccounts);
router.post('/', createAccount);

export const accountRoutes = router;

