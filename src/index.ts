import { createApp } from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { postgresDataSource } from './infrastructure/database/postgres/data-source';
import { connectMongo } from './infrastructure/database/mongo/connection';
import { redis } from './infrastructure/redis/client';

const bootstrap = async (): Promise<void> => {
  try {
    // Try to connect to PostgreSQL
    try {
      if (!postgresDataSource.isInitialized) {
        logger.info('Attempting PostgreSQL connection...');
        await postgresDataSource.initialize();
        logger.info('Connected to PostgreSQL');
      }
    } catch (pgError) {
      logger.warn({
        error: pgError instanceof Error ? pgError.message : JSON.stringify(pgError),
        stack: pgError instanceof Error ? pgError.stack : undefined
      }, 'PostgreSQL connection failed - continuing without database');
    }

    // Try to connect to MongoDB
    try {
      await connectMongo();
    } catch (mongoError) {
      logger.warn({ error: mongoError }, 'MongoDB connection failed - continuing without database');
    }

    // Try to connect to Redis
    try {
      logger.info('Attempting Redis connection...');
      await redis.ping();
      logger.info('Connected to Redis');
    } catch (redisError) {
      logger.warn({ error: redisError }, 'Redis connection failed - continuing without Redis');
    }

    const app = createApp();
    app.listen(env.port, () => {
      logger.info(`Server listening on port ${env.port}`);
      logger.info(`Environment: ${env.nodeEnv}`);
    });
  } catch (error) {
    logger.error({ error: JSON.stringify(error, null, 2) }, 'Failed to bootstrap application');
    process.exit(1);
  }
};

void bootstrap();
