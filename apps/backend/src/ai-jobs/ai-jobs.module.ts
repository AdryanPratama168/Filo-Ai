import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { QueueModule } from '../queue/queue.module';
import { AiJobsController } from './ai-jobs.controller';
import { AiJobsService } from './ai-jobs.service';

@Module({
  imports: [PrismaModule, QueueModule],
  controllers: [AiJobsController],
  providers: [AiJobsService],
})
export class AiJobsModule {}
