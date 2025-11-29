import { Queue } from 'bullmq';
import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AiJobType, CreateAiJobDto, SUPPORTED_JOB_TYPES } from './dto/create-ai-job.dto';

type PayloadDescriptor = { key: string; type: 'string' | 'number' | 'uuid' };

@Injectable()
export class AiJobsService {
  private readonly payloadSchema: Record<AiJobType, PayloadDescriptor[]> = {
    transcribe: [{ key: 'storagePath', type: 'string' }],
    clip_suggestion: [
      { key: 'subtitleTrackId', type: 'uuid' },
      { key: 'sourceVideoId', type: 'uuid' },
    ],
    video_render: [
      { key: 'storagePath', type: 'string' },
      { key: 'start', type: 'number' },
      { key: 'end', type: 'number' },
      { key: 'clipId', type: 'uuid' },
    ],
  };

  constructor(
    private prisma: PrismaService,
    @Inject('AI_JOB_QUEUE') private aiJobQueue: Queue,
  ) {}

  async enqueue(userId: string, body: CreateAiJobDto) {
    if (!body.projectId) {
      throw new BadRequestException('projectId is required');
    }

    const jobType = this.ensureValidJobType(body.jobType);

    const projectId = this.ensureUuid(body.projectId, 'projectId');

    const project = await this.prisma.project.findFirst({
      where: { id: projectId, userId },
      select: { id: true },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const inputPayload = this.validatePayload(jobType, body.inputPayload);

    const created = await this.prisma.aiJob.create({
      data: {
        projectId,
        userId,
        jobType,
        inputPayload,
      },
    });

    await this.aiJobQueue.add(
      jobType,
      {
        jobId: created.id,
        jobType,
        projectId: created.projectId,
        userId: created.userId,
        inputPayload,
      },
      {
        removeOnComplete: true,
        removeOnFail: true,
      },
    );

    return created;
  }

  private ensureValidJobType(jobType: string): AiJobType {
    if (SUPPORTED_JOB_TYPES.includes(jobType as AiJobType)) {
      return jobType as AiJobType;
    }

    throw new BadRequestException(
      `jobType must be one of: ${SUPPORTED_JOB_TYPES.join(', ')}`,
    );
  }

  private validatePayload(jobType: AiJobType, payload?: Prisma.InputJsonValue): Prisma.JsonObject {
    const schema = this.payloadSchema[jobType] ?? [];
    if (schema.length === 0) {
      return this.ensureJsonObject(payload) ?? {};
    }

    const jsonObject = this.ensureJsonObject(payload);
    const missing = schema.filter(
      ({ key }) => jsonObject[key] === undefined || jsonObject[key] === null || jsonObject[key] === '',
    );

    if (missing.length) {
      throw new BadRequestException(
        `inputPayload is missing required fields: ${missing.map((f) => f.key).join(', ')}`,
      );
    }

    for (const { key, type } of schema) {
      if (type === 'number') {
        const normalized = Number(jsonObject[key]);
        if (Number.isNaN(normalized)) {
          throw new BadRequestException(`inputPayload.${key} must be a number`);
        }
        jsonObject[key] = normalized;
        continue;
      }

      if (type === 'uuid') {
        jsonObject[key] = this.ensureUuid(jsonObject[key], `inputPayload.${key}`);
        continue;
      }

      if (typeof jsonObject[key] !== 'string' || jsonObject[key] === '') {
        throw new BadRequestException(`inputPayload.${key} must be a non-empty string`);
      }
    }

    return jsonObject;
  }

  private ensureJsonObject(payload?: Prisma.InputJsonValue): Prisma.JsonObject {
    if (!payload) {
      return {};
    }

    if (typeof payload !== 'object' || Array.isArray(payload)) {
      throw new BadRequestException('inputPayload must be a JSON object');
    }

    return payload as Prisma.JsonObject;
  }

  private ensureUuid(value: unknown, fieldName: string): string {
    if (typeof value !== 'string') {
      throw new BadRequestException(`${fieldName} must be a string UUID`);
    }
    const trimmed = value.trim();
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(trimmed)) {
      throw new BadRequestException(`${fieldName} must be a valid UUID`);
    }
    return trimmed;
  }
}
