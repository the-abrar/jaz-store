import type { Express } from 'express';

export interface StorageProvider {
  uploadFile(file: Express.Multer.File): Promise<{ url: string; filename: string }>;
  deleteFile(filename: string): Promise<void>;
}
