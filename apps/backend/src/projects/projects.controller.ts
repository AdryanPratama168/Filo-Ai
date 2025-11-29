import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { ProjectsService } from './projects.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

type AuthenticatedRequest = Request & { user: { userId: string } };

@Controller('projects')
@UseGuards(JwtAuthGuard)
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() body: any) {
    return this.projectsService.create(req.user.userId, body);
  }

  @Get()
  list(@Req() req: AuthenticatedRequest) {
    return this.projectsService.list(req.user.userId);
  }
}
