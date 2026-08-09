import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { Express } from 'express';
import { uploadController } from './upload.controller.js';
import { uploadRepository } from '../repository/upload.repository.js';
import { storageFactory } from '../storage/storage.factory.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { errorHandler } from '../../../middlewares/error.middleware.js';
import { StorageType } from '../storage/storage.types.js';
import { FileMetadataFactory } from '../metadata/metadata.factory.js';

// Mock dependencies
vi.mock('../repository/upload.repository.js', () => ({
  uploadRepository: {
    findByHash: vi.fn(),
    createFile: vi.fn(),
    createProcessingJob: vi.fn(),
  }
}));

vi.mock('../storage/storage.factory.js', () => ({
  storageFactory: {
    getProvider: vi.fn().mockReturnValue({
      upload: vi.fn(),
    }),
  }
}));

vi.mock('../metadata/metadata.factory.js', () => ({
  FileMetadataFactory: {
    getInstance: vi.fn().mockReturnValue({
      generate: vi.fn(),
    }),
  }
}));

describe('UploadController', () => {
  let app: Express;

  beforeEach(() => {
    vi.clearAllMocks();
    
    app = express();
    app.use(express.json());
    
    app.use((req, res, next) => {
      req.user = { id: 'user123' } as any;
      
      // Mock multer file
      if (req.path === '/api/v1/files/upload') {
        req.file = {
          originalname: 'test.pdf',
          mimetype: 'application/pdf',
          size: 1024,
          buffer: Buffer.from('test data'),
        } as Express.Multer.File;
      }
      
      if (req.path === '/api/v1/files/upload-multiple') {
        req.files = [
          {
            originalname: 'test1.pdf',
            mimetype: 'application/pdf',
            size: 1024,
            buffer: Buffer.from('test data 1'),
          },
          {
            originalname: 'test2.pdf',
            mimetype: 'application/pdf',
            size: 1024,
            buffer: Buffer.from('test data 2'),
          }
        ] as Express.Multer.File[];
      }
      
      next();
    });

    app.post('/api/v1/files/upload', uploadController.uploadSingle);
    app.post('/api/v1/files/upload-multiple', uploadController.uploadMultiple);
    app.use(errorHandler);
  });

  const mockFileRecord = {
    _id: 'file123',
    userId: 'user123',
    originalName: 'test.pdf',
    storedName: 'stored_test.pdf',
    mimeType: 'application/pdf',
    size: 1024,
    storageProvider: StorageType.LOCAL,
    toObject: () => ({ _id: 'file123' }),
  };

  it('should successfully upload a single file', async () => {
    vi.mocked(uploadRepository.findByHash).mockResolvedValue(null);
    vi.mocked(storageFactory.getProvider().upload).mockResolvedValue({
      key: 'stored_test.pdf',
      url: 'http://localhost/stored_test.pdf',
      provider: StorageType.LOCAL,
      mimeType: 'application/pdf',
      size: 1024,
      filename: 'stored_test.pdf',
    });
    vi.mocked(uploadRepository.createFile).mockResolvedValue(mockFileRecord as any);

    const response = await request(app)
      .post('/api/v1/files/upload')
      .send({ toolId: 'tool123' });

    expect(response.status).toBe(HTTP_STATUS.CREATED);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('File uploaded successfully');
    expect(response.body.data.isDuplicate).toBe(false);
  });

  it('should handle duplicate file upload', async () => {
    vi.mocked(uploadRepository.findByHash).mockResolvedValue(mockFileRecord as any);
    vi.mocked(uploadRepository.createProcessingJob).mockResolvedValue({ toObject: () => ({ id: 'job123' }) } as any);

    const response = await request(app)
      .post('/api/v1/files/upload')
      .send({ toolId: 'tool123' });

    expect(response.status).toBe(HTTP_STATUS.CREATED);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toContain('duplicate');
    expect(response.body.data.isDuplicate).toBe(true);
  });

  it('should successfully upload multiple files', async () => {
    vi.mocked(uploadRepository.findByHash).mockResolvedValue(null);
    vi.mocked(storageFactory.getProvider().upload).mockResolvedValue({
      key: 'stored_test.pdf',
      url: 'http://localhost/stored_test.pdf',
      provider: StorageType.LOCAL,
      mimeType: 'application/pdf',
      size: 1024,
      filename: 'stored_test.pdf',
    });
    vi.mocked(uploadRepository.createFile).mockResolvedValue(mockFileRecord as any);

    const response = await request(app)
      .post('/api/v1/files/upload-multiple')
      .send();

    expect(response.status).toBe(HTTP_STATUS.CREATED);
    expect(response.body.success).toBe(true);
    expect(response.body.data.totalProcessed).toBe(2);
    expect(response.body.data.successful).toHaveLength(2);
  });
});
