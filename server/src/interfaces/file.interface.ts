import { Document, Types } from 'mongoose';

export type FileStatus = 'uploading' | 'processed' | 'failed' | 'deleted' | 'expired';
export type StorageProvider = 'local' | 'cloudinary' | 's3' | 'gcs';
export type FileProcessingStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface IFile extends Document {
  userId: Types.ObjectId;
  toolId?: Types.ObjectId | null;
  originalName: string;
  storedName: string;
  mimeType: string;
  size: number;
  cloudinaryUrl?: string | null;
  storageProvider: StorageProvider;
  downloadUrl?: string | null;
  expiresAt?: Date | null;
  processingStatus: FileProcessingStatus;
  fileHash?: string | null;
  status: FileStatus;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
