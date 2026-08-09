import { Document, Types } from 'mongoose';

export type NotificationType = 'info' | 'success' | 'warning' | 'error' | 'system';

export interface INotification extends Document {
  userId: Types.ObjectId;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
