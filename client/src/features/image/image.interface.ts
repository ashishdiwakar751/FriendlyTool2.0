import type { ReactNode } from 'react';
import type {
  ImageCategory,
  ImageCategoryType,
  ImageTool,
  ImageToolId,
  QueueFile,
  ProcessingProgress,
  ImageProcessResult,
  RecentImageItem,
  ImageProcessingOptions,
} from './image.types.js';

export interface IImageService {
  getTools(): Promise<ImageTool[]>;
  getToolsByCategory(category: ImageCategoryType): Promise<ImageTool[]>;
  getFavoriteTools(): Promise<ImageTool[]>;
  toggleFavoriteTool(toolId: string): Promise<string[]>;
  getRecentImageFiles(limit?: number): Promise<RecentImageItem[]>;
  uploadFiles(files: File[], onProgress?: (percent: number) => void): Promise<QueueFile[]>;
  processImageJob(toolId: ImageToolId, files: QueueFile[], options?: ImageProcessingOptions): Promise<ImageProcessResult>;
  pollJobStatus(jobId: string, onUpdate?: (progress: ProcessingProgress) => void): Promise<ImageProcessResult>;
  downloadResult(downloadUrl: string, filename: string): Promise<void>;
  secureDownload(fileId: string, token?: string): Promise<void>;
  cancelJob(jobId: string): Promise<boolean>;
  searchTools(query: string): Promise<ImageTool[]>;
  getCategories(): ImageCategory[];
}

export interface ImageLayoutProps {
  children: ReactNode;
  activeCategory?: ImageCategoryType;
  onSelectCategory?: (category: ImageCategoryType) => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  queueCount?: number;
}

export interface ImageHomePageProps {
  onSelectTool?: (toolId: ImageToolId) => void;
}

export interface ImageSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeCategory: ImageCategoryType;
  onSelectCategory: (category: ImageCategoryType) => void;
  categories: ImageCategory[];
  favoritesCount?: number;
}

export interface ImageToolbarProps {
  activeCategory: ImageCategoryType;
  onCategoryChange: (category: ImageCategoryType) => void;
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
  onProcessFiles: (options?: ImageProcessingOptions) => void;
  isProcessing: boolean;
  activeTool?: ImageTool | null;
}

export interface ProcessingStatusProps {
  progress: ProcessingProgress | null;
  onCancel?: () => void;
}

export interface ResultPanelProps {
  result: ImageProcessResult;
  onDownload: (url: string, filename: string) => void;
  onReset: () => void;
}

export interface ToolCardProps {
  tool: ImageTool;
  isFavorite: boolean;
  onToggleFavorite: (toolId: string) => void;
  onClick: (tool: ImageTool) => void;
}

export interface CategoryTabsProps {
  categories: ImageCategory[];
  activeCategory: ImageCategoryType;
  onSelectCategory: (category: ImageCategoryType) => void;
}

export interface ToolSearchProps {
  value: string;
  onChange: (query: string) => void;
  onClear?: () => void;
  placeholder?: string;
}

export interface RecentImageFilesProps {
  files: RecentImageItem[];
  onDownload: (url: string, filename: string) => void;
  onViewAll?: () => void;
  isLoading?: boolean;
}

export interface FavoriteImageToolsProps {
  tools: ImageTool[];
  onSelectTool: (tool: ImageTool) => void;
  onToggleFavorite: (toolId: string) => void;
  isLoading?: boolean;
}
