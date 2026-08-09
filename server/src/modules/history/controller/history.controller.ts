import { Request, Response } from 'express';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../core/response/ApiResponse.js';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { HistoryService } from '../service/history.service.js';

export const getUserHistory = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(HTTP_STATUS.UNAUTHORIZED).json(new ApiResponse(HTTP_STATUS.UNAUTHORIZED, 'Unauthorized'));
    return;
  }

  const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
  const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
  const status = req.query.status as string | undefined;
  const toolName = req.query.toolName as string | undefined;

  const result = await HistoryService.getUserHistory(userId, {
    page,
    limit,
    status,
    toolName,
  });

  res
    .status(HTTP_STATUS.OK)
    .json(new ApiResponse(HTTP_STATUS.OK, 'History fetched successfully', result));
});

export const getHistoryById = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(HTTP_STATUS.UNAUTHORIZED).json(new ApiResponse(HTTP_STATUS.UNAUTHORIZED, 'Unauthorized'));
    return;
  }

  const { id } = req.params;
  const record = await HistoryService.getHistoryById(userId, id);

  res
    .status(HTTP_STATUS.OK)
    .json(new ApiResponse(HTTP_STATUS.OK, 'History record retrieved', record));
});

export const deleteHistory = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(HTTP_STATUS.UNAUTHORIZED).json(new ApiResponse(HTTP_STATUS.UNAUTHORIZED, 'Unauthorized'));
    return;
  }

  const { id } = req.params;
  await HistoryService.deleteHistory(userId, id);

  res
    .status(HTTP_STATUS.OK)
    .json(new ApiResponse(HTTP_STATUS.OK, 'History record deleted'));
});

export const getDashboardOverview = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(HTTP_STATUS.UNAUTHORIZED).json(new ApiResponse(HTTP_STATUS.UNAUTHORIZED, 'Unauthorized'));
    return;
  }

  const overview = await HistoryService.getDashboardOverview(userId);
  res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, 'Dashboard overview fetched', overview));
});

export const getUserActivities = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(HTTP_STATUS.UNAUTHORIZED).json(new ApiResponse(HTTP_STATUS.UNAUTHORIZED, 'Unauthorized'));
    return;
  }

  const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
  const activities = await HistoryService.getUserActivities(userId, limit);
  res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, 'User activities fetched', activities));
});

export const getUsageStats = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(HTTP_STATUS.UNAUTHORIZED).json(new ApiResponse(HTTP_STATUS.UNAUTHORIZED, 'Unauthorized'));
    return;
  }

  const range = (req.query.range as string) || 'weekly';
  const stats = await HistoryService.getUsageStats(userId, range);
  res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, 'Usage statistics fetched', stats));
});

export const getStorageBreakdown = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(HTTP_STATUS.UNAUTHORIZED).json(new ApiResponse(HTTP_STATUS.UNAUTHORIZED, 'Unauthorized'));
    return;
  }

  const breakdown = await HistoryService.getStorageBreakdown(userId);
  res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, 'Storage breakdown fetched', breakdown));
});

export const getToolShortcuts = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(HTTP_STATUS.UNAUTHORIZED).json(new ApiResponse(HTTP_STATUS.UNAUTHORIZED, 'Unauthorized'));
    return;
  }

  const tools = await HistoryService.getToolShortcuts(userId);
  res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, 'Tool shortcuts fetched', tools));
});

export const getQueueStatus = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(HTTP_STATUS.UNAUTHORIZED).json(new ApiResponse(HTTP_STATUS.UNAUTHORIZED, 'Unauthorized'));
    return;
  }

  const queue = await HistoryService.getQueueStatus(userId);
  res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, 'Queue status fetched', queue));
});

