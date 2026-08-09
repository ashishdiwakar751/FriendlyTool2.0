import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Sparkles, FileText } from 'lucide-react';
import type { PdfHomePageProps } from './pdf.interface.js';
import type {
  PdfCategoryType,
  PdfTool,
  PdfToolId,
  QueueFile,
  ProcessingProgress,
  PdfProcessResult,
  RecentPdfItem,
  PdfProcessingOptions,
} from './pdf.types.js';
import { pdfService } from './pdf.service.js';
import { appFoundationService } from '../../services/app.service.js';

import PdfLayout from './PdfLayout.js';
import PdfToolbar from './PdfToolbar.js';
import CategoryTabs from './CategoryTabs.js';
import FavoritePdfTools from './FavoritePdfTools.js';
import RecentPdfFiles from './RecentPdfFiles.js';
import ToolCard from './ToolCard.js';
import UploadArea from './UploadArea.js';
import FileQueue from './FileQueue.js';
import ProcessingStatus from './ProcessingStatus.js';
import ResultPanel from './ResultPanel.js';

export const PdfHomePage: React.FC<PdfHomePageProps> = ({ onSelectTool: externalOnSelectTool }) => {
  const { toolId } = useParams<{ toolId?: string }>();
  const navigate = useNavigate();
  const isDark = appFoundationService.getTheme() === 'dark';

  // Data states
  const [tools, setTools] = useState<PdfTool[]>([]);
  const categories = pdfService.getCategories();
  const [recentFiles, setRecentFiles] = useState<RecentPdfItem[]>([]);
  const [favoriteTools, setFavoriteTools] = useState<PdfTool[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // View & filter states
  const [activeCategory, setActiveCategory] = useState<PdfCategoryType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Tool execution & workspace states
  const [activeTool, setActiveTool] = useState<PdfTool | null>(null);
  const [fileQueue, setFileQueue] = useState<QueueFile[]>([]);
  const [processingProgress, setProcessingProgress] = useState<ProcessingProgress | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeResult, setActiveResult] = useState<PdfProcessResult | null>(null);

  // Fetch initial tools and data
  useEffect(() => {
    loadData();
  }, []);

  // Sync active tool based on URL param toolId
  useEffect(() => {
    if (tools.length > 0 && toolId) {
      const found = tools.find(
        (t) => t.id === toolId || t.route.endsWith(`/${toolId}`)
      );
      if (found) {
        setActiveTool(found);
      }
    } else if (!toolId) {
      setActiveTool(null);
    }
  }, [toolId, tools]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const allTools = await pdfService.getTools();
      const recents = await pdfService.getRecentPdfFiles();
      const favs = await pdfService.getFavoriteTools();

      setTools(allTools);
      setRecentFiles(recents);
      setFavoriteTools(favs);
    } catch {
      appFoundationService.showToast('error', 'Failed to load PDF tools catalog');
    } finally {
      setIsLoading(false);
    }
  };

  // Filter tools based on category and search query
  const filteredTools = tools.filter((tool) => {
    const matchesCategory = activeCategory === 'all' || tool.category === activeCategory;
    const matchesSearch =
      !searchQuery ||
      tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Handle favorite toggle
  const handleToggleFavorite = async (toolId: string) => {
    await pdfService.toggleFavoriteTool(toolId);
    const updatedTools = await pdfService.getTools();
    const updatedFavs = await pdfService.getFavoriteTools();
    setTools(updatedTools);
    setFavoriteTools(updatedFavs);
  };

  // Select tool to enter execution workspace
  const handleSelectTool = (tool: PdfTool) => {
    setActiveTool(tool);
    setActiveResult(null);
    setProcessingProgress(null);
    navigate(`/pdf/${tool.id}`);
    if (externalOnSelectTool) {
      externalOnSelectTool(tool.id);
    }
  };

  // Deselect tool to return to catalog
  const handleBackToCatalog = () => {
    setActiveTool(null);
    navigate('/pdf');
    setFileQueue([]);
    setProcessingProgress(null);
    setIsProcessing(false);
    setActiveResult(null);
  };

  // Handle uploaded files
  const handleFilesSelected = async (newFiles: File[]) => {
    // Deduplicate against existing queue by name+size fingerprint
    const deduped = newFiles.filter((newFile) => {
      const isDuplicate = fileQueue.some(
        (existing) => existing.name === newFile.name && existing.size === newFile.size
      );
      return !isDuplicate;
    });

    if (deduped.length === 0) {
      appFoundationService.showToast('info', 'All selected files are already in the queue.');
      return;
    }

    if (deduped.length < newFiles.length) {
      appFoundationService.showToast('info', `${newFiles.length - deduped.length} duplicate file(s) skipped.`);
    }

    const uploadedQueue = await pdfService.uploadFiles(deduped);
    setFileQueue((prev) => [...prev, ...uploadedQueue]);
    appFoundationService.showToast('success', `${deduped.length} ${deduped.length === 1 ? 'file' : 'files'} added to queue`);
  };

  // Remove file from queue
  const handleRemoveFile = (fileId: string) => {
    setFileQueue((prev) => prev.filter((f) => f.id !== fileId));
  };

  // Clear all files
  const handleClearAll = () => {
    setFileQueue([]);
  };

  // Execute processing
  const handleProcessFiles = async (options?: PdfProcessingOptions) => {
    if (!activeTool || fileQueue.length === 0) return;

    setIsProcessing(true);
    const jobId = `job_${Date.now()}`;

    try {
      // Poll progress stages for UX feedback
      await pdfService.pollJobStatus(jobId, (progress) => {
        setProcessingProgress(progress);
      }, activeTool.id);

      // Execute the actual PDF job and capture result
      const finalResult = await pdfService.processPdfJob(activeTool.id, fileQueue, options);
      setActiveResult(finalResult);

      // Refresh recent files
      const updatedRecents = await pdfService.getRecentPdfFiles();
      setRecentFiles(updatedRecents);
      appFoundationService.showToast('success', `${activeTool.name} execution completed!`);
    } catch (err: any) {
      appFoundationService.showToast('error', err?.message || 'Execution failed. Please try again.');
    } finally {
      setIsProcessing(false);
      setProcessingProgress(null);
    }
  };

  // Download handler
  const handleDownload = (url: string, filename: string) => {
    pdfService.downloadResult(url, filename);
  };

  return (
    <PdfLayout
      activeCategory={activeCategory}
      onSelectCategory={setActiveCategory}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      queueCount={fileQueue.length}
    >
      <div className="space-y-6">
        {/* Top Workspace Header when tool selected */}
        {activeTool ? (
          <div className="space-y-6">
            {/* Back button & tool header */}
            <div className="flex items-center justify-between">
              <button
                onClick={handleBackToCatalog}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-2 border transition-all ${
                  isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <ArrowLeft className="w-4 h-4" />
                <span>All PDF Tools</span>
              </button>

              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20 capitalize">
                  {activeTool.category}
                </span>
                {activeTool.badge && (
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20">
                    {activeTool.badge}
                  </span>
                )}
              </div>
            </div>

            {/* Active Tool Banner */}
            <div className={`p-8 rounded-3xl border ${
              isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h1 className={`text-2xl font-extrabold flex items-center space-x-2 ${
                    isDark ? 'text-slate-100' : 'text-slate-900'
                  }`}>
                    <span>{activeTool.name}</span>
                    {activeTool.badge?.includes('AI') && <Sparkles className="w-5 h-5 text-rose-500" />}
                  </h1>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {activeTool.description}
                  </p>
                </div>

                <div className={`text-xs p-3 rounded-2xl border text-center ${
                  isDark ? 'bg-slate-800/50 border-slate-700/60 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}>
                  <span className="block font-bold text-rose-500">{activeTool.maxFiles} Files Max</span>
                  <span className="text-[10px] text-slate-400">Up to {activeTool.maxSizeMB}MB each</span>
                </div>
              </div>
            </div>

            {/* Active Result View */}
            {activeResult ? (
              <ResultPanel
                result={activeResult}
                onDownload={handleDownload}
                onReset={() => {
                  setActiveResult(null);
                  setFileQueue([]);
                }}
              />
            ) : isProcessing ? (
              /* Processing Progress View */
              <ProcessingStatus
                progress={processingProgress}
                onCancel={() => setIsProcessing(false)}
              />
            ) : (
              /* Upload & Queue View */
              <div className="space-y-6">
                <UploadArea
                  onFilesSelected={handleFilesSelected}
                  acceptedFormats={activeTool.acceptedFormats}
                  maxFiles={activeTool.maxFiles}
                  maxSizeMB={activeTool.maxSizeMB}
                  title={`Upload files for ${activeTool.name}`}
                  subtitle="Drag and drop or click to select"
                />

                <FileQueue
                  files={fileQueue}
                  onRemoveFile={handleRemoveFile}
                  onClearAll={handleClearAll}
                  onReorderFiles={setFileQueue}
                  onProcessFiles={handleProcessFiles}
                  isProcessing={isProcessing}
                  activeTool={activeTool}
                />
              </div>
            )}
          </div>
        ) : (
          /* Catalog Homepage View */
          <div className="space-y-8">
            {/* Hero Banner */}
            <div className={`p-8 sm:p-10 rounded-3xl border relative overflow-hidden ${
              isDark
                ? 'bg-gradient-to-r from-slate-900 via-slate-900 to-rose-950/40 border-slate-800'
                : 'bg-gradient-to-r from-rose-500/5 via-amber-500/5 to-rose-500/10 border-rose-500/20 shadow-sm'
            }`}>
              <div className="relative z-10 max-w-2xl space-y-3">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20 text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Phase 10.5 — PDF Tools Suite</span>
                </div>
                <h1 className={`text-2xl sm:text-3xl font-black tracking-tight ${
                  isDark ? 'text-slate-100' : 'text-slate-900'
                }`}>
                  Complete Professional PDF & AI Document Platform
                </h1>
                <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Merge, split, compress, convert, lock, unlock, sign, OCR, translate, and chat with your PDF documents effortlessly.
                </p>
              </div>
            </div>

            {/* Favorite Tools Quick Access */}
            <FavoritePdfTools
              tools={favoriteTools}
              onSelectTool={handleSelectTool}
              onToggleFavorite={handleToggleFavorite}
              isLoading={isLoading}
            />

            {/* Search & Category Filter Toolbar */}
            <PdfToolbar
              activeCategory={activeCategory}
              onCategoryChange={setActiveCategory}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              totalToolsCount={filteredTools.length}
            />

            {/* Horizontal Category Selector Tabs */}
            <CategoryTabs
              categories={categories}
              activeCategory={activeCategory}
              onSelectCategory={setActiveCategory}
            />

            {/* Tools Catalog Grid / List */}
            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-44 rounded-2xl bg-slate-800/40 animate-pulse" />
                ))}
              </div>
            ) : filteredTools.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <FileText className="w-10 h-10 text-slate-500 mx-auto opacity-40" />
                <p className={`text-sm font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                  No tools found matching &quot;{searchQuery}&quot;
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('all');
                  }}
                  className="text-xs font-semibold text-rose-500 underline"
                >
                  Reset filters and view all tools
                </button>
              </div>
            ) : (
              <div className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
                  : 'space-y-3'
              }>
                {filteredTools.map((tool) => (
                  <ToolCard
                    key={tool.id}
                    tool={tool}
                    isFavorite={favoriteTools.some((f) => f.id === tool.id)}
                    onToggleFavorite={handleToggleFavorite}
                    onClick={handleSelectTool}
                  />
                ))}
              </div>
            )}

            {/* Recent PDF History Section */}
            <RecentPdfFiles
              files={recentFiles}
              onDownload={handleDownload}
              isLoading={isLoading}
            />
          </div>
        )}
      </div>
    </PdfLayout>
  );
};

export default PdfHomePage;
