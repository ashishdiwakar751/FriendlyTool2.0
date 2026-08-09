export interface IStandardResponse<T = unknown> {
  success: boolean;
  statusCode: number;
  message: string;
  data?: T;
  errors?: unknown;
  timestamp: string;
}

export interface IErrorResponse {
  success: boolean;
  statusCode: number;
  message: string;
  errors?: unknown;
  stack?: string;
  timestamp: string;
}

export * from './user.interface.js';
export * from './admin.interface.js';
export * from './tool.interface.js';
export * from './file.interface.js';
export * from './history.interface.js';
export * from './feedback.interface.js';
export * from './notification.interface.js';
export * from './settings.interface.js';
export * from './activityLog.interface.js';
export * from './processingJob.interface.js';


