import { createApp } from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { postgresDataSource } from './infrastructure/database/postgres/data-source';
import { connectMongo } from './infrastructure/database/mongo/connection';

const bootstrap = async (): Promise<void> => {
  try {
    // Initialize PostgreSQL connection
    let postgresHealth = 'disconnected';
    try {
      if (!postgresDataSource.isInitialized) {
        logger.info({ 
          service: 'postgresql',
          action: 'connection_attempt',
          host: process.env.DB_HOST || 'localhost',
          database: process.env.DB_NAME || 'events'
        }, 'Initializing PostgreSQL connection');
        
        const startTime = Date.now();
        await postgresDataSource.initialize();
        const duration = Date.now() - startTime;
        
        postgresHealth = 'connected';
        logger.info({ 
          service: 'postgresql',
          status: 'connected',
          duration_ms: duration,
          entities_loaded: postgresDataSource.entityMetadatas.length
        }, 'PostgreSQL connection established successfully');
      }
    } catch (pgError) {
      postgresHealth = 'error';
      logger.error({ 
        service: 'postgresql',
        status: 'failed',
        error: pgError instanceof Error ? pgError.message : String(pgError),
        error_code: pgError instanceof Error && 'code' in pgError ? pgError.code : undefined,
        stack: pgError instanceof Error ? pgError.stack : undefined
      }, 'PostgreSQL connection failed - service degraded');
    }

    // Initialize MongoDB connection
    let mongoHealth = 'disconnected';
    try {
      const startTime = Date.now();
      await connectMongo();
      const duration = Date.now() - startTime;
      
      mongoHealth = 'connected';
      logger.info({ 
        service: 'mongodb',
        status: 'connected',
        duration_ms: duration,
        uri_masked: env.mongo.uri.replace(/:([^:@]+)@/, ':***@')
      }, 'MongoDB connection established successfully');
    } catch (mongoError) {
      mongoHealth = 'error';
      logger.error({ 
        service: 'mongodb',
        status: 'failed',
        error: mongoError instanceof Error ? mongoError.message : String(mongoError),
        error_code: mongoError instanceof Error && 'code' in mongoError ? mongoError.code : undefined
      }, 'MongoDB connection failed - service degraded');
    }

    const app = createApp();
    app.listen(env.port, () => {
      const serviceHealth = {
        postgres: postgresHealth,
        mongodb: mongoHealth,
        overall: (postgresHealth === 'connected' && mongoHealth === 'connected') ? 'healthy' : 'degraded'
      };
      
      logger.info({
        service: 'http_server',
        status: 'ready',
        port: env.port,
        environment: env.nodeEnv,
        process_id: process.pid,
        node_version: process.version,
        uptime_ms: process.uptime() * 1000,
        health_status: serviceHealth,
        timestamp: new Date().toISOString()
      }, `Application server started successfully on port ${env.port}`);
      
      if (serviceHealth.overall === 'degraded') {
        logger.warn({
          health_status: serviceHealth,
          impact: 'Some features may be unavailable'
        }, 'Service started with degraded health - database connections failed');
      }
    });
  } catch (error) {
    logger.fatal({
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      process_id: process.pid,
      environment: env.nodeEnv,
      timestamp: new Date().toISOString()
    }, 'Application bootstrap failed - terminating process');
    process.exit(1);
  }
};

void bootstrap();
