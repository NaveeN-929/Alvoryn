import dotenv from 'dotenv';
import path from 'node:path';

const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
dotenv.config({ path: path.resolve(process.cwd(), envFile) });

type Booleanish = 'true' | 'false' | '1' | '0';

const parseBool = (value: string | undefined, fallback = false): boolean => {
  if (!value) return fallback;
  return ['true', '1', 'yes'].includes(value.toLowerCase());
};

const parseOrigins = (value: string | undefined, fallback: string[]): string[] => {
  if (!value) return fallback;
  return value
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
};

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  sessionSecret: process.env.SESSION_SECRET ?? 'change-me',
  jwtSecret: process.env.JWT_SECRET ?? 'jwt-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS ?? 12),

  postgres: {
    host: process.env.POSTGRES_HOST ?? 'localhost',
    port: Number(process.env.POSTGRES_PORT ?? 5432),
    database: process.env.POSTGRES_DB ?? 'events',
    user: process.env.POSTGRES_USER ?? 'postgres',
    password: process.env.POSTGRES_PASSWORD ?? 'postgres',
    logging: parseBool(process.env.POSTGRES_LOGGING, false),
    ssl: parseBool(process.env.POSTGRES_SSL as Booleanish | undefined, false)
  },

  mongo: {
    uri: process.env.MONGO_URI ?? 'mongodb://localhost:27017/events'
  },

  redis: {
    url: process.env.REDIS_URL ?? 'redis://localhost:6379',
    queuePrefix: process.env.QUEUE_PREFIX ?? 'events'
  },

  corsOrigins: parseOrigins(process.env.CORS_ORIGINS, [
    'http://localhost:5678',
    'https://localhost:8443'
  ])
};

