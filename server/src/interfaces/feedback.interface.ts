import { Document, Types } from 'mongoose';

export type FeedbackStatus = 'pending' | 'reviewed' | 'resolved' | 'archived';

export interface IFeedback extends Document {
  userId: Types.ObjectId;
  rating: number;
  message: string;
  status: FeedbackStatus;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
