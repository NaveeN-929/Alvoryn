import { Request, Response } from 'express';
import { AccountService } from '../services/account.service';
import { asyncHandler } from '../../../utils/async-handler';

const service = new AccountService();

export const listAccounts = asyncHandler(async (_req: Request, res: Response) => {
  const accounts = await service.list();
  res.json({ data: accounts });
});

export const createAccount = asyncHandler(async (req: Request, res: Response) => {
  const account = await service.create(req.body);
  res.status(201).json({ data: account });
});


