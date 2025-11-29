import { Prisma } from '@prisma/client';
export const SUPPORTED_JOB_TYPES = ['transcribe', 'clip_suggestion', 'video_render'] as const;
export type AiJobType = (typeof SUPPORTED_JOB_TYPES)[number];

export interface CreateAiJobDto {
  projectId: string;
  jobType: AiJobType;
  inputPayload?: Prisma.InputJsonValue;
}
