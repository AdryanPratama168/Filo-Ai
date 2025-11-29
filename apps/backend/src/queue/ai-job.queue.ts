import { Queue } from 'bullmq';

export const AiJobQueue = new Queue('ai_jobs_queue', {
  connection: {
    host: process.env.REDIS_HOST || 'localhost',
    port: Number(process.env.REDIS_PORT) || 6379,
  },
});
