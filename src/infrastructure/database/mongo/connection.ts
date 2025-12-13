import mongoose from 'mongoose';
import { env } from '../../../config/env';
import { logger } from '../../../config/logger';

export const connectMongo = async (): Promise<void> => {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongo.uri);
  logger.info('Connected to MongoDB');
};

