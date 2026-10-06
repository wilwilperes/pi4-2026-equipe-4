import { ConnectionOptions } from 'bullmq';

export function getBullRedisConnection(): ConnectionOptions {
  const port = Number(process.env.REDIS_PORT ?? 6379);
  return {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: Number.isFinite(port) ? port : 6379,
  };
}
