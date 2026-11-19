import * as crypto from 'crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { StorageProvider } from './storage-provider';
import { v2 as cloudinary } from 'cloudinary';
import { Express } from 'express';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];

@Injectable()
export class CloudinaryStorageProvider implements StorageProvider {
  constructor() {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
  }

  private validateFile(file: Express.Multer.File) {
    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException('File too large. Maximum size is 5 MB.');
    }

    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException('Invalid file type. Only PNG, JPG, and WEBP are allowed.');
    }

    const ext = (file.originalname?.match(/\.([^.]+)$/)?.[1] ?? '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes('.' + ext)) {
      throw new BadRequestException('Invalid file extension. Only PNG, JPG, and WEBP are allowed.');
    }

    const header = file.buffer.slice(0, 4);
    if (!this.isValidImageHeader(header, '.' + ext)) {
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

    const ext = (file.originalname?.match(/\.([^.]+)$/)?.[1] ?? '').toLowerCase();
    const randomName = `jaz_store_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;

    const result = await cloudinary.uploader.upload(
      `data:${file.mimetype};base64,${file.buffer.toString('base64')}`,
      {
        public_id: randomName,
        resource_type: 'image',
        format: ext,
      },
    );

    return {
      url: result.secure_url,
      filename: result.public_id,
    };
  }

  async deleteFile(filename: string): Promise<void> {
    try {
      await cloudinary.uploader.destroy(filename);
    } catch {
      // Ignore errors on delete - file may not exist
    }
  }
}
