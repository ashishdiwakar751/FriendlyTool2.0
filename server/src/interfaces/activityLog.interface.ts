import { Document, Types } from 'mongoose';

export type ActivityLogStatus = 'success' | 'failure' | 'warning';
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface IActivityLog extends Document {
  userId?: Types.ObjectId | null;
  action: string;
  ip: string;
  device?: string | null;
  browser?: string | null;
  status: ActivityLogStatus;
  details?: Record<string, unknown> | null;
  requestId?: string | null;
  endpoint?: string | null;
  httpMethod?: HttpMethod | null;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
