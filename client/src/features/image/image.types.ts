import type { ThemeMode } from '../../types/app.types.js';

export type ImageCategoryType = 'all' | 'basic' | 'compression' | 'ai';

export type ImageToolId =
  | 'compress'
  | 'resize'
  | 'crop'
  | 'rotate'
  | 'watermark'
  | 'bg-remove'
  | 'bg-change'
  | 'convert'
  | 'ai-upscale'
  | 'ocr';

export interface ImageCategory {
  id: ImageCategoryType;
  name: string;
  description: string;
  iconName: string;
  count: number;
}

export interface ImageTool {
  id: ImageToolId;
  name: string;
  category: ImageCategoryType;
  description: string;
  iconName: string;
  route: string;
  isFavorite?: boolean;
  usageCount: number;
  badge?: string;
  acceptedFormats: string[];
  maxFiles: number;
  maxSizeMB: number;
}

export type FileQueueStatus = 'pending' | 'uploading' | 'ready' | 'processing' | 'completed' | 'error';

export interface QueueFile {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  status: FileQueueStatus;
  progress: number;
  error?: string;
  previewUrl?: string;
  width?: number;
  height?: number;
}

export type TaskStatusStage =
  | 'idle'
  | 'uploading'
  | 'queued'
  | 'processing'
  | 'optimizing'
  | 'finalizing'
  | 'completed'
  | 'failed';

export interface ProcessingProgress {
  jobId: string;
  toolId: ImageToolId;
  stage: TaskStatusStage;
  progress: number;
  message: string;
  startTime: number;
  estimatedTimeRemainingSec?: number;
}

export interface ResultFile {
  id: string;
  name: string;
  size: number;
  url: string;
  downloadUrl: string;
  mimeType: string;
  width?: number;
  height?: number;
  previewUrl?: string;
}

export interface ImageProcessResult {
  jobId: string;
  toolId: ImageToolId;
  toolName: string;
  status: 'success' | 'failed';
  resultFiles: ResultFile[];
  originalSizeTotal: number;
  resultSizeTotal: number;
  savingsPercentage?: number;
  durationMs: number;
  completedAt: string;
  summaryText?: string;
}

export interface RecentImageItem {
  id: string;
  jobId: string;
  fileName: string;
  fileSize: number;
  toolId: ImageToolId;
  toolName: string;
  status: 'completed' | 'failed';
  createdAt: string;
  downloadUrl: string;
  previewUrl?: string;
}

export interface ImageProcessingOptions {
  quality?: number;
  format?: 'jpg' | 'png' | 'webp' | 'avif' | 'gif';
  width?: number;
  height?: number;
  cropX?: number;
  cropY?: number;
  cropWidth?: number;
  cropHeight?: number;
  rotationDegrees?: 90 | 180 | 270;
  watermarkText?: string;
  watermarkOpacity?: number;
  scaleFactor?: 2 | 4;
  targetBgColor?: string;
  ocrLanguage?: string;
  [key: string]: unknown;
}

export interface ImageState {
  activeCategory: ImageCategoryType;
  searchQuery: string;
  favoriteToolIds: string[];
  recentFiles: RecentImageItem[];
  fileQueue: QueueFile[];
  activeToolId: ImageToolId | null;
  processingProgress: ProcessingProgress | null;
  activeResult: ImageProcessResult | null;
  themeMode: ThemeMode;
  isLoading: boolean;
  error: string | null;
}
