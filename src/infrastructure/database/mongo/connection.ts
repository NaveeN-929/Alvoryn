import mongoose from 'mongoose';
import { env } from '../../../config/env';
import { logger } from '../../../config/logger';

export const connectMongo = async (): Promise<void> => {
  mongoose.set('strictQuery', true);
  
  logger.debug({
    service: 'mongodb',
    action: 'connection_attempt',
    uri_masked: env.mongo.uri.replace(/:([^:@]+)@/, ':***@')
  }, 'Attempting MongoDB connection');
  
  await mongoose.connect(env.mongo.uri);
  
  logger.debug({
    service: 'mongodb',
    connection_state: mongoose.connection.readyState,
    database_name: mongoose.connection.db?.databaseName
  }, 'MongoDB connection initialized');
};

