import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { BadRequestException, Injectable } from '@nestjs/common';
import { Express } from 'express';
import { StorageProvider } from './storage-provider';

const UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'products');
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];

@Injectable()
export class LocalStorageProvider implements StorageProvider {
  constructor() {
    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }
  }

  private validateFile(file: Express.Multer.File) {
    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException('File too large. Maximum size is 5 MB.');
    }

    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException('Invalid file type. Only PNG, JPG, and WEBP are allowed.');
    }

    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      throw new BadRequestException('Invalid file extension. Only PNG, JPG, and WEBP are allowed.');
    }

    const header = file.buffer.slice(0, 4);
    if (!this.isValidImageHeader(header, ext)) {
      throw new BadRequestException(
        'File content does not match declared type. Invalid image file.',
      );
    }
  }

  private isValidImageHeader(header: Buffer, ext: string): boolean {
    if (ext === '.png') {
      return header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47;
    }
    if (ext === '.jpg' || ext === '.jpeg') {
      return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    }
    if (ext === '.webp') {
      return header[0] === 0x52 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x42;
    }
    return false;
  }

  async uploadFile(file: Express.Multer.File): Promise<{ url: string; filename: string }> {
    this.validateFile(file);

    const ext = path.extname(file.originalname).toLowerCase();
    const randomName = crypto.randomBytes(16).toString('hex') + ext;
    const filePath = path.join(UPLOAD_DIR, randomName);

    fs.writeFileSync(filePath, file.buffer);

    const url = `/uploads/products/${randomName}`;
    return { url, filename: randomName };
  }

  async deleteFile(filename: string): Promise<void> {
    const filePath = path.join(UPLOAD_DIR, filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}
