import fs from 'fs';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { CloudinaryStorageProvider } from './cloudinary-storage.provider';
import { LocalStorageProvider } from './local-storage.provider';
import { UploadService } from './upload.service';
import cloudinaryMock from 'cloudinary';
import type { Express } from 'express';

jest.mock('fs', () => ({
  existsSync: jest.fn(() => false),
  mkdirSync: jest.fn(),
  writeFileSync: jest.fn(),
  unlinkSync: jest.fn(),
}));

jest.mock('cloudinary', () => ({
  v2: {
    uploader: {
      upload: jest.fn(),
      destroy: jest.fn(),
    },
    config: jest.fn(),
  },
}));

function makeFile(overrides: Partial<Express.Multer.File> = {}): Express.Multer.File {
  return {
    fieldname: 'file',
    originalname: 'test.png',
    encoding: '7bit',
    mimetype: 'image/png',
    size: 1024,
    destination: '',
    filename: 'test.png',
    path: '',
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, ...Array(100).fill(0)]),
    ...overrides,
  } as Express.Multer.File;
}

describe('LocalStorageProvider', () => {
  let provider: LocalStorageProvider;

  beforeEach(() => {
    jest.clearAllMocks();
    provider = new LocalStorageProvider();
  });

  it('uploads a valid PNG file and returns url and filename', async () => {
    const file = makeFile();
    const result = await provider.uploadFile(file);

    expect(fs.writeFileSync).toHaveBeenCalled();
    expect(result.url).toMatch(/^\/uploads\/products\/[0-9a-f]+\.png$/);
    expect(result.filename).toMatch(/^[0-9a-f]+\.png$/);
    expect(result.url).toContain(result.filename);
  });

  it('rejects file larger than 5 MB', async () => {
    const file = makeFile({ size: 6 * 1024 * 1024 });
    await expect(provider.uploadFile(file)).rejects.toThrow('File too large');
  });

  it('rejects invalid MIME type', async () => {
    const file = makeFile({ mimetype: 'application/exe' });
    await expect(provider.uploadFile(file)).rejects.toThrow('Invalid file type');
  });

  it('rejects renamed .exe with .png extension (magic bytes mismatch)', async () => {
    const file = makeFile({
      originalname: 'malware.png',
      buffer: Buffer.from([0x4d, 0x5a, 0x90, 0x00]),
    });
    await expect(provider.uploadFile(file)).rejects.toThrow('Invalid image file');
  });

  it('deletes an existing file', async () => {
    (fs.existsSync as jest.Mock).mockReturnValue(true);
    await provider.deleteFile('abc123.png');
    expect(fs.unlinkSync).toHaveBeenCalledWith(expect.stringContaining('abc123.png'));
  });

  it('does not throw when deleting a non-existent file', async () => {
    (fs.existsSync as jest.Mock).mockReturnValue(false);
    await expect(provider.deleteFile('missing.png')).resolves.toBeUndefined();
  });
});

describe('CloudinaryStorageProvider', () => {
  let provider: CloudinaryStorageProvider;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
    process.env.CLOUDINARY_API_KEY = 'test-key';
    process.env.CLOUDINARY_API_SECRET = 'test-secret';
    provider = new CloudinaryStorageProvider();
  });

  it('configures cloudinary with env vars', () => {
    expect(cloudinaryMock.v2.config).toHaveBeenCalledWith({
      cloud_name: 'test-cloud',
      api_key: 'test-key',
      api_secret: 'test-secret',
      secure: true,
    });
  });

  it('uploads a valid PNG file and returns cloudinary url and public_id', async () => {
    const file = makeFile();
    (cloudinaryMock.v2.uploader.upload as any).mockResolvedValue({
      secure_url: 'https://res.cloudinary.com/test-cloud/image/upload/v123/jaz_store_abc.png',
      public_id: 'jaz_store_abc',
    });

    const result = await provider.uploadFile(file);

    expect(cloudinaryMock.v2.uploader.upload).toHaveBeenCalled();
    expect(result.url).toBe(
      'https://res.cloudinary.com/test-cloud/image/upload/v123/jaz_store_abc.png',
    );
    expect(result.filename).toBe('jaz_store_abc');
  });

  it('rejects file larger than 5 MB', async () => {
    const file = makeFile({ size: 6 * 1024 * 1024 });
    await expect(provider.uploadFile(file)).rejects.toThrow('File too large');
  });

  it('rejects invalid MIME type', async () => {
    const file = makeFile({ mimetype: 'application/exe' });
    await expect(provider.uploadFile(file)).rejects.toThrow('Invalid file type');
  });

  it('rejects renamed .exe with .png extension (magic bytes mismatch)', async () => {
    const file = makeFile({
      originalname: 'malware.png',
      buffer: Buffer.from([0x4d, 0x5a, 0x90, 0x00]),
    });
    await expect(provider.uploadFile(file)).rejects.toThrow('Invalid image file');
  });

  it('deletes a file by public_id', async () => {
    (cloudinaryMock.v2.uploader.destroy as any).mockResolvedValue({ result: 'ok' });
    await provider.deleteFile('jaz_store_abc');
    expect(cloudinaryMock.v2.uploader.destroy).toHaveBeenCalledWith('jaz_store_abc');
  });

  it('does not throw when delete fails', async () => {
    (cloudinaryMock.v2.uploader.destroy as any).mockRejectedValue(new Error('not found'));
    await expect(provider.deleteFile('missing')).resolves.toBeUndefined();
  });
});

describe('UploadService', () => {
  let service: UploadService;

  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.STORAGE_PROVIDER;
    service = new UploadService();
  });

  it('defaults to LocalStorageProvider when STORAGE_PROVIDER is unset', async () => {
    const file = makeFile();
    const result = await service.uploadFile(file);
    expect(result.url).toMatch(/^\/uploads\/products\//);
  });

  it('uses CloudinaryStorageProvider when STORAGE_PROVIDER=cloudinary', async () => {
    process.env.STORAGE_PROVIDER = 'cloudinary';
    process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
    process.env.CLOUDINARY_API_KEY = 'test-key';
    process.env.CLOUDINARY_API_SECRET = 'test-secret';
    (cloudinaryMock.v2.uploader.upload as any).mockResolvedValue({
      secure_url: 'https://res.cloudinary.com/test-cloud/image/upload/v123/img.png',
      public_id: 'img',
    });

    const svc = new UploadService();
    const file = makeFile();
    const result = await svc.uploadFile(file);

    expect(cloudinaryMock.v2.uploader.upload).toHaveBeenCalled();
    expect(result.url).toContain('cloudinary.com');
  });

  it('delegates deleteFile to the provider', async () => {
    const file = makeFile();
    await service.uploadFile(file);
    expect(fs.writeFileSync).toHaveBeenCalled();

    (fs.existsSync as jest.Mock).mockReturnValueOnce(true);
    await service.deleteFile('test.png');
    expect(fs.unlinkSync).toHaveBeenCalled();
  });
});
