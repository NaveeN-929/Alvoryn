import Redis from 'ioredis';
import { env } from '../../config/env';

export const redis = new Redis(env.redis.url, {
  maxRetriesPerRequest: 1,
  enableReadyCheck: true
});

