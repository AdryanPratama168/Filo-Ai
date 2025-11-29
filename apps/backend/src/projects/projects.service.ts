import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ProjectsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, data: { name: string; description?: string; type: string }) {
    return this.prisma.project.create({
      data: {
        userId,
        name: data.name,
        description: data.description,
        type: data.type,
      },
    });
  }

  async list(userId: string) {
    return this.prisma.project.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
