import { Queue, Worker, type Processor } from 'bullmq';
import { env } from '../../config/env';
import { redis } from '../redis/client';

interface QueueOptions {
  name: string;
}

export const createQueue = ({ name }: QueueOptions): Queue => {
  return new Queue(`${env.redis.queuePrefix}:${name}`, {
    connection: redis.options as never
  });
};

export const registerWorker = <T>(name: string, processor: Processor<T>): Worker<T> => {
  // QueueScheduler is no longer needed in newer versions of BullMQ
  return new Worker(`${env.redis.queuePrefix}:${name}`, processor, {
    connection: redis.options as never
  });
};

