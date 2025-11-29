import { Body, Controller, Post, Req, UnauthorizedException, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { AiJobsService } from './ai-jobs.service';
import type { CreateAiJobDto } from './dto/create-ai-job.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

type AuthenticatedRequest = Request & { user: { userId: string } };

@Controller('ai-jobs')
@UseGuards(JwtAuthGuard)
export class AiJobsController {
  constructor(private readonly aiJobsService: AiJobsService) {}

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() body: CreateAiJobDto) {
    if (!req.user?.userId) {
      throw new UnauthorizedException();
    }

    return this.aiJobsService.enqueue(req.user.userId, body);
  }
}
