import { AiJobQueue } from './ai-job.queue';

export const QueueProvider = {
  provide: 'AI_JOB_QUEUE',
  useValue: AiJobQueue,
};
