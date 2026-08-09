import { Document, Types } from 'mongoose';

export type HistoryStatus = 'completed' | 'failed' | 'pending' | 'processing';

export interface IHistory extends Document {
  userId: Types.ObjectId;
  toolId: Types.ObjectId;
  fileId?: Types.ObjectId | null;
  toolName: string;
  status: HistoryStatus;
  processingTime: number;
  downloadCount: number;
  ipAddress?: string | null;
  device?: string | null;
  browser?: string | null;
  country?: string | null;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
