import type { ReactNode } from 'react';
import type {
  PdfCategory,
  PdfCategoryType,
  PdfTool,
  PdfToolId,
  QueueFile,
  ProcessingProgress,
  PdfProcessResult,
  RecentPdfItem,
  PdfProcessingOptions,
} from './pdf.types.js';

export interface IPdfService {
  getTools(): Promise<PdfTool[]>;
  getToolsByCategory(category: PdfCategoryType): Promise<PdfTool[]>;
  getFavoriteTools(): Promise<PdfTool[]>;
  toggleFavoriteTool(toolId: string): Promise<string[]>;
  getRecentPdfFiles(limit?: number): Promise<RecentPdfItem[]>;
  uploadFiles(files: File[], onProgress?: (percent: number) => void): Promise<QueueFile[]>;
  processPdfJob(toolId: PdfToolId, files: QueueFile[], options?: PdfProcessingOptions): Promise<PdfProcessResult>;
  pollJobStatus(jobId: string, onUpdate?: (progress: ProcessingProgress) => void, toolId?: PdfToolId): Promise<PdfProcessResult>;
  downloadResult(downloadUrl: string, filename: string): Promise<void>;
  secureDownload(fileId: string, token?: string): Promise<void>;
  cancelJob(jobId: string): Promise<boolean>;
  searchTools(query: string): Promise<PdfTool[]>;
  getCategories(): PdfCategory[];
}

export interface PdfLayoutProps {
  children: ReactNode;
  activeCategory?: PdfCategoryType;
  onSelectCategory?: (category: PdfCategoryType) => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  queueCount?: number;
}

export interface PdfHomePageProps {
  onSelectTool?: (toolId: PdfToolId) => void;
}

export interface PdfSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeCategory: PdfCategoryType;
  onSelectCategory: (category: PdfCategoryType) => void;
  categories: PdfCategory[];
  favoritesCount?: number;
}

export interface PdfToolbarProps {
  activeCategory: PdfCategoryType;
  onCategoryChange: (category: PdfCategoryType) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  viewMode: 'grid' | 'list';
  onViewModeChange: (mode: 'grid' | 'list') => void;
  totalToolsCount: number;
}

export interface UploadAreaProps {
  onFilesSelected: (files: File[]) => void;
  acceptedFormats?: string[];
  maxFiles?: number;
  maxSizeMB?: number;
  multiple?: boolean;
  isUploading?: boolean;
  disabled?: boolean;
  title?: string;
  subtitle?: string;
}

export interface FileQueueProps {
  files: QueueFile[];
  onRemoveFile: (fileId: string) => void;
  onClearAll: () => void;
  onReorderFiles?: (reorderedFiles: QueueFile[]) => void;
  onProcessFiles: (options?: PdfProcessingOptions) => void;
  isProcessing: boolean;
  activeTool?: PdfTool | null;
}

export interface ProcessingStatusProps {
  progress: ProcessingProgress | null;
  onCancel?: () => void;
}

export interface ResultPanelProps {
  result: PdfProcessResult;
  onDownload: (url: string, filename: string) => void;
  onReset: () => void;
}

export interface ToolCardProps {
  tool: PdfTool;
  isFavorite: boolean;
  onToggleFavorite: (toolId: string) => void;
  onClick: (tool: PdfTool) => void;
}

export interface CategoryTabsProps {
  categories: PdfCategory[];
  activeCategory: PdfCategoryType;
  onSelectCategory: (category: PdfCategoryType) => void;
}

export interface ToolSearchProps {
  value: string;
  onChange: (query: string) => void;
  onClear?: () => void;
  placeholder?: string;
}

export interface RecentPdfFilesProps {
  files: RecentPdfItem[];
  onDownload: (url: string, filename: string) => void;
  onViewAll?: () => void;
  isLoading?: boolean;
}

export interface FavoritePdfToolsProps {
  tools: PdfTool[];
  onSelectTool: (tool: PdfTool) => void;
  onToggleFavorite: (toolId: string) => void;
  isLoading?: boolean;
}
