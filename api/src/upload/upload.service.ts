import { Injectable, NotFoundException } from '@nestjs/common';
import { CloudinaryStorageProvider } from './cloudinary-storage.provider';
import { LocalStorageProvider } from './local-storage.provider';
import { StorageProvider } from './storage-provider';
import { Express } from 'express';

@Injectable()
export class UploadService {
  private provider: StorageProvider;

  constructor() {
    this.provider = this.createProvider();
  }

  private createProvider(): StorageProvider {
    const providerName = (process.env.STORAGE_PROVIDER ?? 'local').toLowerCase();
    if (providerName === 'cloudinary') {
      return new CloudinaryStorageProvider();
    }
    return new LocalStorageProvider();
  }

  async uploadFile(file: Express.Multer.File): Promise<{ url: string; filename: string }> {
    return this.provider.uploadFile(file);
  }

  async deleteFile(filename: string): Promise<void> {
    await this.provider.deleteFile(filename);
  }
}
