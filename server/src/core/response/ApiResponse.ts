import { HttpStatusCode } from '../../constants/httpStatusCodes.js';
import { IStandardResponse } from '../../interfaces/index.js';

export class ApiResponse<T = unknown> implements IStandardResponse<T> {
  public readonly success: boolean;
  public readonly statusCode: HttpStatusCode;
  public readonly message: string;
  public readonly data?: T;
  public readonly errors?: unknown;
  public readonly timestamp: string;

  constructor(statusCode: HttpStatusCode, message: string, data?: T, errors?: unknown) {
    this.success = statusCode < 400;
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;
    this.errors = errors;
    this.timestamp = new Date().toISOString();
  }
}
