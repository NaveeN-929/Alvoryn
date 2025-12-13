import Redis from 'ioredis';
import { env } from '../../config/env';

export const redis = new Redis(env.redis.url, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  retryStrategy(times) {
    const delay = Math.min(times * 50, 2000);
    return delay;
  }
});

