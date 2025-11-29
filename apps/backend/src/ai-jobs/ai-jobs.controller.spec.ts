import { Test, TestingModule } from '@nestjs/testing';
import { AiJobsController } from './ai-jobs.controller';
import { AiJobsService } from './ai-jobs.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

describe('AiJobsController', () => {
  let controller: AiJobsController;
  const aiJobsService = { enqueue: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AiJobsController],
      providers: [
        {
          provide: AiJobsService,
          useValue: aiJobsService,
        },
        {
          provide: JwtAuthGuard,
          useValue: { canActivate: () => true },
        },
      ],
    }).compile();

    controller = module.get<AiJobsController>(AiJobsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
