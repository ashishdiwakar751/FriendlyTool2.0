import { Document } from 'mongoose';

export type AdminRole = 'superadmin' | 'admin' | 'moderator';

export interface IAdmin extends Document {
  name: string;
  email: string;
  password?: string;
  role: AdminRole;
  lastLogin?: Date | null;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
