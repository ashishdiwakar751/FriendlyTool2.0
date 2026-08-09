import { Document, Types } from 'mongoose';

export type JobStatus = 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';
export type JobPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface IProcessingJob extends Document {
  userId: Types.ObjectId;
  toolId: Types.ObjectId;
  inputFileId?: Types.ObjectId | null;
  outputFileId?: Types.ObjectId | null;
  jobType: string;
  status: JobStatus;
  progress: number;
  priority: JobPriority;
  attempts: number;
  maxAttempts: number;
  errorMessage?: string | null;
  resultData?: Record<string, unknown> | null;
  startedAt?: Date | null;
  completedAt?: Date | null;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
