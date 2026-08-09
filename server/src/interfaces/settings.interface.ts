import { Document } from 'mongoose';

export interface ISettings extends Document {
  siteName: string;
  maintenanceMode: boolean;
  maxUploadSize: number;
  defaultLanguage: string;
  defaultTheme: string;
  allowedFileTypes: string[];
  maintenanceMessage: string;
  contactEmail: string;
  supportEmail: string;
  defaultTimezone: string;
  maxDailyUploads: number;
  allowRegistration: boolean;
  allowGoogleLogin: boolean;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
