import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../core/response/ApiResponse.js';
import { HTTP_STATUS } from '../constants/httpStatusCodes.js';
import { RESPONSE_MESSAGES } from '../constants/messages.js';
import { SystemHealth } from '../types/index.js';

export const getHealthStatus = asyncHandler(async (_req: Request, res: Response) => {
  const dbStateMap: Record<number, SystemHealth['database']['status']> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const currentDbState = mongoose.connection.readyState;
  const dbStatus = dbStateMap[currentDbState] || 'disconnected';

  const healthInfo: SystemHealth = {
    status: currentDbState === 1 ? 'healthy' : 'degraded',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    database: {
      status: dbStatus,
    },
  };

  const responseStatus = HTTP_STATUS.OK;

  res
    .status(responseStatus)
    .json(new ApiResponse(responseStatus, RESPONSE_MESSAGES.HEALTH_CHECK_SUCCESS, healthInfo));
});

export const getReadinessStatus = asyncHandler(async (_req: Request, res: Response) => {
  const currentDbState = mongoose.connection.readyState;
  const isReady = currentDbState === 1;

  const responseData = {
    ready: isReady,
    database: currentDbState === 1 ? 'connected' : 'disconnected',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  };

  const responseStatus = isReady ? HTTP_STATUS.OK : HTTP_STATUS.SERVICE_UNAVAILABLE;
  res
    .status(responseStatus)
    .json(new ApiResponse(responseStatus, isReady ? 'Service is ready' : 'Service unavailable', responseData));
});

export const getLivenessStatus = asyncHandler(async (_req: Request, res: Response) => {
  const responseData = {
    live: true,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  };

  res
    .status(HTTP_STATUS.OK)
    .json(new ApiResponse(HTTP_STATUS.OK, 'Service is live', responseData));
});
