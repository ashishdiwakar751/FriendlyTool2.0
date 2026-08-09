import type { ThemeMode } from '../../types/app.types.js';

export type PdfCategoryType = 'all' | 'basic' | 'conversion' | 'security' | 'ocr' | 'ai';

export type PdfToolId =
  | 'merge'
  | 'split'
  | 'compress'
  | 'rotate'
  | 'watermark'
  | 'extract'
  | 'delete'
  | 'pdf-to-image'
  | 'image-to-pdf'
  | 'pdf-to-word'
  | 'word-to-pdf'
  | 'pdf-to-excel'
  | 'pdf-to-powerpoint'
  | 'powerpoint-to-pdf'
  | 'pdf-to-text'
  | 'text-to-pdf'
  | 'pdf-to-html'
  | 'html-to-pdf'
  | 'pdf-to-zip'
  | 'lock'
  | 'unlock'
  | 'sign'
  | 'verify'
  | 'redact'
  | 'pdf-ocr'
  | 'image-ocr'
  | 'searchable-pdf'
  | 'ai-summarize'
  | 'ai-translate'
  | 'ai-chat'
  | 'ai-explain'
  | 'ai-notes'
  | 'ai-quiz';

export interface PdfCategory {
  id: PdfCategoryType;
  name: string;
  description: string;
  iconName: string;
  count: number;
}

export interface PdfTool {
  id: PdfToolId;
  name: string;
  category: PdfCategoryType;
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
  pageCount?: number;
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
  toolId: PdfToolId;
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
  pages?: number;
}

export interface PdfProcessResult {
  jobId: string;
  toolId: PdfToolId;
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

export interface RecentPdfItem {
  id: string;
  jobId: string;
  fileName: string;
  fileSize: number;
  toolId: PdfToolId;
  toolName: string;
  status: 'completed' | 'failed';
  createdAt: string;
  downloadUrl: string;
}

export interface PdfProcessingOptions {
  compressionLevel?: 'low' | 'medium' | 'high';
  password?: string;
  rotationDegrees?: 90 | 180 | 270;
  watermarkText?: string;
  watermarkOpacity?: number;
  targetLanguage?: string;
  ocrLanguage?: string;
  pagesToExtract?: string;
  pagesToDelete?: string;
  aiPrompt?: string;
  [key: string]: unknown;
}

export interface PdfState {
  activeCategory: PdfCategoryType;
  searchQuery: string;
  favoriteToolIds: string[];
  recentFiles: RecentPdfItem[];
  fileQueue: QueueFile[];
  activeToolId: PdfToolId | null;
  processingProgress: ProcessingProgress | null;
  activeResult: PdfProcessResult | null;
  themeMode: ThemeMode;
  isLoading: boolean;
  error: string | null;
}
