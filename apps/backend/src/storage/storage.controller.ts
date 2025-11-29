import { Controller, Get, Query } from '@nestjs/common';
import { StorageService } from './storage.service';

@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Get('upload-url')
  async getUploadUrl(
    @Query('key') key: string,
    @Query('contentType') contentType: string,
  ) {
    const url = await this.storageService.getUploadUrl(key, contentType);
    return { url };
  }

  @Get('download-url')
  async getDownloadUrl(@Query('key') key: string) {
    const url = await this.storageService.getDownloadUrl(key);
    return { url };
  }
}
