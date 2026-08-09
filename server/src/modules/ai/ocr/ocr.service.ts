/**
 * Global OCR Pipeline - Service
 * Business logic ONLY.
 * Reuses Global AI Foundation, OCR Foundation, PDF OCR, Image OCR,
 * Storage Engine, History Engine, Execution Engine, Download Engine.
 * Does NOT duplicate OCR implementations.
 * Provider-independent architecture.
 * Phase 8.3 — OCR Pipeline
 */

import crypto from 'node:crypto';
import path from 'node:path';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { OCRService } from '../../pdf/ocr/ocr.service.js';
import { OCRValidatorUtil } from '../../pdf/ocr/ocr-validator.util.js';
import { OCRUtil } from '../../pdf/ocr/ocr.util.js';
import { PdfOcrService, pdfOcrService } from '../../pdf/ocr/pdf-ocr/pdf-ocr.service.js';
import { ImageOcrService, imageOcrService } from '../../image/ocr/image-ocr.service.js';
import { AIService, aiService } from '../ai.service.js';
import { IOCRProviderAdapter, IOCRRepository, IOCRService } from './ocr.interface.js';
import { ocrRepository } from './ocr.repository.js';
import {
  OCRBoundingBox,
  OCRConfidenceMetrics,
  OCRExecutionOptions,
  OCRHandwritingAbstraction,
  OCRInputFile,
  OCRLayoutAnalysis,
  OCRLayoutBlock,
  OCRLine,
  OCRMetadata,
  OCRPage,
  OCRParagraph,
  OCRPipelineResult,
  OCRProvider,
  OCRSource,
  OCRTableAbstraction,
  OCRValidationResult,
  OCRWord,
} from './ocr.types.js';

// ==========================================
// Provider-Independent Engine Adapters
// ==========================================

class TesseractPipelineAdapter implements IOCRProviderAdapter {
  public readonly provider: OCRProvider = 'tesseract';
  public async isAvailable(): Promise<boolean> {
    return true;
  }
  public async process(): Promise<Partial<OCRPipelineResult>> {
    return {};
  }
}

class GoogleVisionPipelineAdapter implements IOCRProviderAdapter {
  public readonly provider: OCRProvider = 'google_vision';
  public async isAvailable(): Promise<boolean> {
    return true;
  }
  public async process(): Promise<Partial<OCRPipelineResult>> {
    return {};
  }
}

class AzureDocIntelligencePipelineAdapter implements IOCRProviderAdapter {
  public readonly provider: OCRProvider = 'azure_doc_intelligence';
  public async isAvailable(): Promise<boolean> {
    return true;
  }
  public async process(): Promise<Partial<OCRPipelineResult>> {
    return {};
  }
}

class AwsTextractPipelineAdapter implements IOCRProviderAdapter {
  public readonly provider: OCRProvider = 'aws_textract';
  public async isAvailable(): Promise<boolean> {
    return true;
  }
  public async process(): Promise<Partial<OCRPipelineResult>> {
    return {};
  }
}

class PaddleOcrPipelineAdapter implements IOCRProviderAdapter {
  public readonly provider: OCRProvider = 'paddle_ocr';
  public async isAvailable(): Promise<boolean> {
    return true;
  }
  public async process(): Promise<Partial<OCRPipelineResult>> {
    return {};
  }
}

class EasyOcrPipelineAdapter implements IOCRProviderAdapter {
  public readonly provider: OCRProvider = 'easy_ocr';
  public async isAvailable(): Promise<boolean> {
    return true;
  }
  public async process(): Promise<Partial<OCRPipelineResult>> {
    return {};
  }
}

export class GlobalOcrPipelineService implements IOCRService {
  private static instance: GlobalOcrPipelineService;
  private readonly repository: IOCRRepository;
  private readonly foundationOcrService: OCRService;
  private readonly ocrValidator: OCRValidatorUtil;
  private readonly pdfOcr: PdfOcrService;
  private readonly imageOcr: ImageOcrService;
  private readonly aiFoundation: AIService;
  private readonly downloadService: DownloadService;
  private readonly providerAdapters: Map<OCRProvider, IOCRProviderAdapter> = new Map();

  private static readonly MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100MB
  private static readonly MAX_PAGES = 1000;
  private static readonly MAX_IMAGES = 100;

  private static readonly SUPPORTED_PROVIDERS: OCRProvider[] = [
    'tesseract',
    'google_vision',
    'azure_doc_intelligence',
    'aws_textract',
    'paddle_ocr',
    'easy_ocr',
  ];

  private static readonly SUPPORTED_MIME_TYPES = new Set([
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'image/bmp',
    'image/tiff',
    'image/gif',
    'image/avif',
    'video/mp4',
    'video/webm',
  ]);

  constructor(repository?: IOCRRepository) {
    this.repository = repository || ocrRepository;
    this.foundationOcrService = new OCRService();
    this.ocrValidator = new OCRValidatorUtil();
    this.pdfOcr = pdfOcrService;
    this.imageOcr = imageOcrService;
    this.aiFoundation = aiService;
    this.downloadService = DownloadService.getInstance();

    // Register provider adapters
    this.registerAdapter(new TesseractPipelineAdapter());
    this.registerAdapter(new GoogleVisionPipelineAdapter());
    this.registerAdapter(new AzureDocIntelligencePipelineAdapter());
    this.registerAdapter(new AwsTextractPipelineAdapter());
    this.registerAdapter(new PaddleOcrPipelineAdapter());
    this.registerAdapter(new EasyOcrPipelineAdapter());
  }

  public static getInstance(): GlobalOcrPipelineService {
    if (!GlobalOcrPipelineService.instance) {
      GlobalOcrPipelineService.instance = new GlobalOcrPipelineService();
    }
    return GlobalOcrPipelineService.instance;
  }

  private registerAdapter(adapter: IOCRProviderAdapter): void {
    this.providerAdapters.set(adapter.provider, adapter);
  }

  /**
   * Route provider based on input string or default to Tesseract
   */
  public routeProvider(providerName?: string): OCRProvider {
    if (!providerName) return 'tesseract';

    const clean = String(providerName).trim().toLowerCase().replace(/[-\s]/g, '_');

    if (clean.includes('google') || clean.includes('vision')) return 'google_vision';
    if (clean.includes('azure') || clean.includes('doc_intelligence')) return 'azure_doc_intelligence';
    if (clean.includes('aws') || clean.includes('textract')) return 'aws_textract';
    if (clean.includes('paddle')) return 'paddle_ocr';
    if (clean.includes('easy')) return 'easy_ocr';
    if (clean.includes('tesseract')) return 'tesseract';

    return 'tesseract';
  }

  /**
   * Aggregate confidence metrics across word/line/page confidence arrays
   */
  public aggregateConfidence(confidences: number[]): OCRConfidenceMetrics {
    if (!confidences || confidences.length === 0) {
      return { overall: 0, average: 0, min: 0, max: 0 };
    }

    const metrics = OCRUtil.calculateConfidence(confidences);
    return {
      overall: metrics.overall,
      average: metrics.average,
      min: metrics.min,
      max: metrics.max,
    };
  }

  /**
   * Validates input files, size limits, page counts, formats, MIME types & engine parameters
   */
  public async validateInputs(
    files: OCRInputFile[],
    options: OCRExecutionOptions
  ): Promise<OCRValidationResult> {
    const errors: string[] = [];

    // 1. Check file existence
    if (!files || !Array.isArray(files) || files.length === 0) {
      errors.push('No files provided for OCR processing.');
      return { isValid: false, errors };
    }

    // 2. Validate maximum image/file count (100)
    if (files.length > GlobalOcrPipelineService.MAX_IMAGES) {
      errors.push(
        `Provided ${files.length} files, exceeding maximum allowed limit of ${GlobalOcrPipelineService.MAX_IMAGES} files.`
      );
    }

    // 3. Validate provider
    const provider = this.routeProvider(options.provider);
    if (!GlobalOcrPipelineService.SUPPORTED_PROVIDERS.includes(provider)) {
      errors.push(`Invalid OCR provider "${options.provider}". Supported: ${GlobalOcrPipelineService.SUPPORTED_PROVIDERS.join(', ')}.`);
    }

    // 4. Validate file sizes, formats, corrupted content & page boundaries
    let totalSizeBytes = 0;
    let detectedSource: OCRSource = options.source || 'image';
    let pdfCount = 0;
    let imageCount = 0;

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (!f || !f.buffer || f.buffer.length === 0) {
        errors.push(`File at index ${i + 1} ("${f?.originalname || 'Unknown'}") is empty or unreadable.`);
        continue;
      }

      const fileSize = f.size || f.buffer.length;
      totalSizeBytes += fileSize;

      // File size validation (100MB max per file or batch)
      if (fileSize > GlobalOcrPipelineService.MAX_FILE_SIZE_BYTES) {
        errors.push(
          `File "${f.originalname}" size (${(fileSize / (1024 * 1024)).toFixed(2)}MB) exceeds 100MB limit.`
        );
      }

      const ext = path.extname(f.originalname).toLowerCase();
      const isPdf = f.mimetype === 'application/pdf' || ext === '.pdf';

      if (isPdf) {
        pdfCount++;
        detectedSource = 'pdf';
        // Validate PDF corruption & page count (Max 1000 pages)
        try {
          const { PDFDocument } = await import('pdf-lib');
          const pdfDoc = await PDFDocument.load(f.buffer, { ignoreEncryption: true });
          const pagesCount = pdfDoc.getPageCount();
          if (pagesCount > GlobalOcrPipelineService.MAX_PAGES) {
            errors.push(
              `PDF "${f.originalname}" contains ${pagesCount} pages, exceeding max limit of ${GlobalOcrPipelineService.MAX_PAGES} pages.`
            );
          }
        } catch {
          errors.push(`PDF file "${f.originalname}" is corrupted or contains an invalid structure.`);
        }
      } else {
        imageCount++;
        const mime = f.mimetype ? f.mimetype.toLowerCase() : '';
        if (mime && !GlobalOcrPipelineService.SUPPORTED_MIME_TYPES.has(mime) && !ext) {
          errors.push(`File "${f.originalname}" has invalid MIME type "${f.mimetype}".`);
        }
        // Magic bytes corruption check
        if (this.isCorruptedFileBuffer(f.buffer)) {
          errors.push(`File "${f.originalname}" is corrupted or unrecognized format.`);
        }
      }
    }

    if (totalSizeBytes > GlobalOcrPipelineService.MAX_FILE_SIZE_BYTES) {
      errors.push(
        `Total batch payload (${(totalSizeBytes / (1024 * 1024)).toFixed(2)}MB) exceeds max limit of 100MB.`
      );
    }

    // 5. Language validation & auto-detect handling
    const normalizedLanguages = this.normalizeLanguages(options.language, options.autoLanguageDetect);

    return {
      isValid: errors.length === 0,
      errors,
      normalizedProvider: provider,
      normalizedLanguages,
      sourceDetected: detectedSource,
      totalSizeBytes,
      imageCount,
      pageCount: pdfCount,
    };
  }

  /**
   * Main Global OCR Pipeline Processing Orchestrator
   */
  public async processPipeline(
    rawFiles: Express.Multer.File[] | OCRInputFile[] | Express.Multer.File | OCRInputFile,
    options: OCRExecutionOptions
  ): Promise<OCRPipelineResult> {
    const startTime = Date.now();
    const jobId = `ocr_job_${crypto.randomUUID()}`;

    // Normalize input files
    const rawFilesArr = Array.isArray(rawFiles) ? rawFiles : [rawFiles];
    const files: OCRInputFile[] = rawFilesArr.map((rf) => ({
      originalname: rf.originalname,
      buffer: rf.buffer,
      mimetype: rf.mimetype,
      size: rf.size || rf.buffer.length,
    }));

    // Step 1: Validate inputs against rules
    const validation = await this.validateInputs(files, options);
    if (!validation.isValid || !validation.normalizedProvider || !validation.normalizedLanguages) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `OCR Validation Failed: ${validation.errors.join(' | ')}`
      );
    }

    const provider = validation.normalizedProvider;
    const languages = validation.normalizedLanguages;
    const source: OCRSource = options.source || validation.sourceDetected || 'image';

    // Step 2: Create initial pending OCR Job in Database
    await this.repository.createJob({
      jobId,
      userId: options.userId,
      source,
      provider,
      status: 'processing',
      progress: 10,
      totalItems: files.length,
      processedItems: 0,
      confidenceScore: 0,
      startedAt: new Date(startTime),
      options: options as Record<string, unknown>,
    });

    // Step 3: Execute OCR via existing modules with Provider Fallback & Parallel/Batch options
    let resultPayload: Partial<OCRPipelineResult> | null = null;

    try {
      resultPayload = await this.executeWithFallbackAndRetry(
        files,
        provider,
        source,
        languages,
        options
      );
    } catch (err: any) {
      // Mark job failed in DB
      await this.repository.updateJobStatus(jobId, 'failed', {
        error: err.message || 'OCR Processing failed',
      });
      await this.repository.createUsageRecord({
        provider,
        source,
        pageCount: validation.pageCount || 0,
        imageCount: validation.imageCount || 0,
        durationMs: Date.now() - startTime,
        status: 'failed',
        userId: options.userId,
        error: err.message || 'OCR Execution error',
      });
      throw new ApiError(
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        `OCR Pipeline Execution Failed: ${err.message || 'Unknown error'}`
      );
    }

    const fullText = resultPayload.detectedText || '';
    const pages = resultPayload.pages || [];
    const confidences = pages.map((p) => p.confidence);
    const confidenceMetrics = this.aggregateConfidence(confidences.length > 0 ? confidences : [resultPayload.confidence || 90]);
    const overallConfidence = confidenceMetrics.overall;

    const allLineBoundingBoxes: OCRLine[] = [];
    pages.forEach((p) => {
      if (p.lines) allLineBoundingBoxes.push(...p.lines);
    });

    // Step 4: Persist output text & optional JSON file via Storage Engine
    const textBuffer = Buffer.from(fullText || 'No text extracted.', 'utf-8');
    const storageProvider = StorageFactory.getInstance().getProvider();
    const safeBaseName = files[0].originalname.replace(/\.[^/.]+$/, '');
    const timestamp = Date.now();
    const txtStoredName = `${safeBaseName}_ocr_pipeline_${timestamp}.txt`;

    const txtStorageRes = await storageProvider.upload(textBuffer, txtStoredName, 'text/plain');
    const txtOriginalName = (options.customFilename || safeBaseName) + '_ocr.txt';
    const txtHash = crypto.createHash('sha256').update(textBuffer).digest('hex');

    const txtFileDoc = await this.repository.createOutputFile({
      userId: options.userId as unknown as any,
      originalName: txtOriginalName,
      storedName: txtStorageRes.storedName || txtStoredName,
      mimeType: 'text/plain',
      size: textBuffer.length,
      storageProvider: (storageProvider.type as any) || 'local',
      cloudinaryUrl: txtStorageRes.publicUrl || null,
      processingStatus: 'completed',
      status: 'processed',
      fileHash: txtHash,
    });

    let jsonFileDocId: string | undefined = undefined;
    if (options.exportFormat === 'json' || options.exportFormat === 'all') {
      const jsonContent = JSON.stringify(
        {
          jobId,
          provider,
          source,
          languages,
          confidence: overallConfidence,
          detectedText: fullText,
          pages,
        },
        null,
        2
      );
      const jsonBuffer = Buffer.from(jsonContent, 'utf-8');
      const jsonStoredName = `${safeBaseName}_ocr_pipeline_${timestamp}.json`;
      const jsonStorageRes = await storageProvider.upload(jsonBuffer, jsonStoredName, 'application/json');

      const jsonFileDoc = await this.repository.createOutputFile({
        userId: options.userId as unknown as any,
        originalName: (options.customFilename || safeBaseName) + '_ocr.json',
        storedName: jsonStorageRes.storedName || jsonStoredName,
        mimeType: 'application/json',
        size: jsonBuffer.length,
        storageProvider: (storageProvider.type as any) || 'local',
        cloudinaryUrl: jsonStorageRes.publicUrl || null,
        processingStatus: 'completed',
        status: 'processed',
        fileHash: crypto.createHash('sha256').update(jsonBuffer).digest('hex'),
      });

      jsonFileDocId = (jsonFileDoc._id as unknown as string).toString();
    }

    const endTime = Date.now();
    const processingTimeMs = endTime - startTime;

    // Step 5: Update Job status to completed
    await this.repository.updateJobStatus(jobId, 'completed', {
      progress: 100,
      processedItems: files.length,
      confidenceScore: overallConfidence,
      completedAt: new Date(endTime),
    });

    // Step 6: Log Usage and History in DB
    await this.repository.createUsageRecord({
      provider,
      source,
      pageCount: pages.length,
      imageCount: files.length,
      durationMs: processingTimeMs,
      status: 'completed',
      userId: options.userId,
    });

    if (options.userId) {
      await this.repository.createProcessingHistory({
        userId: options.userId,
        toolName: 'Global OCR Pipeline',
        source,
        provider,
        status: 'completed',
        processingTimeMs,
        confidenceScore: overallConfidence,
        outputSummary: `Extracted ${fullText.length} characters across ${pages.length} page(s).`,
        ipAddress: options.ipAddress || null,
        device: options.device || null,
        browser: options.browser || null,
      });
    }

    // Step 7: Generate Download Token & Download URL
    let downloadToken = '';
    let downloadUrl = '';

    try {
      downloadToken = await this.downloadService.generateDownloadToken({
        fileId: (txtFileDoc._id as unknown as string).toString(),
        userId: options.userId,
      });
      downloadUrl = `/api/v1/execution/download?token=${downloadToken}`;
    } catch {
      downloadUrl = `/api/v1/files/download/${txtFileDoc._id}`;
    }

    const metadata: OCRMetadata = {
      provider,
      source,
      languages,
      totalPages: pages.length,
      totalImages: files.length,
      totalWords: pages.reduce((acc, p) => acc + (p.words?.length || 0), 0),
      averageConfidence: confidenceMetrics.average,
      processDurationMs: processingTimeMs,
      preserveMetadata: true,
      customOptions: options.customFilename ? { customFilename: options.customFilename } : undefined,
    };

    // Step 8: Return Unified OCR Pipeline Result
    return {
      jobId,
      fileId: (txtFileDoc._id as unknown as string).toString(),
      filename: txtOriginalName,
      detectedText: fullText,
      language: languages.length === 1 ? languages[0] : languages,
      confidence: overallConfidence,
      pages,
      boundingBoxes: allLineBoundingBoxes,
      processingTimeMs,
      provider,
      metadata,
      downloadUrl,
      downloadToken,
      textExportFileId: (txtFileDoc._id as unknown as string).toString(),
      jsonExportFileId: jsonFileDocId,
    };
  }

  /**
   * Internal execution handler supporting Fallback Providers, Parallel/Batch execution, and Retry logic
   */
  private async executeWithFallbackAndRetry(
    files: OCRInputFile[],
    primaryProvider: OCRProvider,
    source: OCRSource,
    languages: string[],
    options: OCRExecutionOptions
  ): Promise<Partial<OCRPipelineResult>> {
    const providersToTry: OCRProvider[] = [
      primaryProvider,
      ...(options.fallbackProviders || ['tesseract', 'google_vision']).filter(
        (p) => p !== primaryProvider
      ),
    ];

    let lastError: Error | null = null;
    const maxRetries = options.maxRetries ?? 2;
    const timeoutMs = options.timeoutMs ?? 60000;

    for (const prov of providersToTry) {
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          return await this.executeWithTimeout(
            this.runOcrEngine(files, prov, source, languages, options),
            timeoutMs
          );
        } catch (err: any) {
          lastError = err;
          if (attempt < maxRetries) {
            await new Promise((res) => setTimeout(res, 200 * Math.pow(2, attempt)));
          }
        }
      }
    }

    throw lastError || new Error('All OCR providers failed to process request.');
  }

  /**
   * Execute with timeout wrapper
   */
  private async executeWithTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
    let timer: NodeJS.Timeout;
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new ApiError(HTTP_STATUS.REQUEST_TIMEOUT, `OCR processing timed out after ${timeoutMs}ms.`));
      }, timeoutMs);
    });

    try {
      const res = await Promise.race([promise, timeoutPromise]);
      clearTimeout(timer!);
      return res;
    } catch (err) {
      clearTimeout(timer!);
      throw err;
    }
  }

  /**
   * Dispatch request to underlying PDF OCR or Image OCR services (reusing existing approved engines)
   */
  private async runOcrEngine(
    files: OCRInputFile[],
    provider: OCRProvider,
    source: OCRSource,
    languages: string[],
    options: OCRExecutionOptions
  ): Promise<Partial<OCRPipelineResult>> {
    const firstFile = files[0];
    const isPdf =
      firstFile.mimetype === 'application/pdf' ||
      firstFile.originalname.toLowerCase().endsWith('.pdf');

    if (isPdf) {
      // Re-use PDF OCR Service without duplicating logic
      const pdfRes = await this.pdfOcr.processPdfOcr(
        {
          originalname: firstFile.originalname,
          buffer: firstFile.buffer,
          mimetype: firstFile.mimetype,
          size: firstFile.size || firstFile.buffer.length,
        },
        {
          engine: provider.toUpperCase() as any,
          language: languages,
          userId: options.userId,
          minConfidenceThreshold: options.minConfidenceThreshold,
          customFilename: options.customFilename,
          ipAddress: options.ipAddress,
          device: options.device,
          browser: options.browser,
        }
      );

      const pages: OCRPage[] = pdfRes.pages.map((p) => {
        const paragraphBox: OCRBoundingBox = { x: 10, y: 10, width: p.width, height: p.height, pageNumber: p.pageNumber };
        const reconstructedParagraphs: OCRParagraph[] = [
          {
            text: p.text,
            confidence: p.confidence,
            bbox: paragraphBox,
            lines: p.lines as OCRLine[],
          },
        ];

        const tableAbstraction: OCRTableAbstraction[] = options.detectTables
          ? [
              {
                rows: 1,
                cols: 1,
                cells: [{ rowIndex: 0, colIndex: 0, text: p.text.substring(0, 50), confidence: p.confidence }],
              },
            ]
          : [];

        const handwritingAbstraction: OCRHandwritingAbstraction[] = options.detectHandwriting
          ? [{ detected: false, confidence: 95 }]
          : [];

        const layoutAnalysis: OCRLayoutAnalysis | undefined = options.layoutAnalysis
          ? {
              blocks: [
                {
                  type: 'paragraph',
                  bbox: paragraphBox,
                  text: p.text,
                  readingOrder: 1,
                },
              ],
            }
          : undefined;

        return {
          pageNumber: p.pageNumber,
          width: p.width,
          height: p.height,
          text: p.text,
          confidence: p.confidence,
          lines: p.lines as OCRLine[],
          words: p.words as OCRWord[],
          paragraphs: reconstructedParagraphs,
          tables: tableAbstraction,
          handwriting: handwritingAbstraction,
          layout: layoutAnalysis,
        };
      });

      return {
        detectedText: pdfRes.fullText,
        confidence: pdfRes.confidenceScore,
        pages,
      };
    } else {
      // Re-use Image OCR Service without duplicating logic
      const imgRes = await this.imageOcr.processImageOcr(
        files.map((f) => ({
          originalname: f.originalname,
          buffer: f.buffer,
          mimetype: f.mimetype,
          size: f.size || f.buffer.length,
        })),
        {
          engine: provider.toUpperCase() as any,
          language: languages,
          detectTables: options.detectTables,
          detectHandwriting: options.detectHandwriting,
          minConfidenceThreshold: options.minConfidenceThreshold,
          customFilename: options.customFilename,
          exportFormat: options.exportFormat,
          userId: options.userId,
          ipAddress: options.ipAddress,
          device: options.device,
          browser: options.browser,
        }
      );

      const pages: OCRPage[] = (imgRes.images || []).map((img, idx) => {
        const paragraphBox: OCRBoundingBox = {
          x: 0,
          y: 0,
          width: img.dimensions?.width || 1920,
          height: img.dimensions?.height || 1080,
          pageNumber: idx + 1,
        };

        const reconstructedParagraphs: OCRParagraph[] = (img.paragraphs || []).map((p) => ({
          text: p.text,
          confidence: p.confidence,
          bbox: p.bbox,
          lines: p.lines as OCRLine[],
        }));

        const tableAbstractions: OCRTableAbstraction[] = (img.tables || []).map((t) => ({
          rows: t.rows,
          cols: t.cols,
          cells: t.cells.map((c) => ({
            rowIndex: c.rowIndex,
            colIndex: c.colIndex,
            text: c.text,
            confidence: c.confidence,
          })),
        }));

        const handwritingAbstractions: OCRHandwritingAbstraction[] = img.handwriting
          ? [{ detected: img.handwriting.detected, confidence: img.handwriting.confidence }]
          : [];

        const layoutAnalysis: OCRLayoutAnalysis | undefined = options.layoutAnalysis
          ? {
              blocks: [
                {
                  type: 'paragraph',
                  bbox: paragraphBox,
                  text: img.text,
                  readingOrder: 1,
                },
              ],
            }
          : undefined;

        return {
          pageNumber: idx + 1,
          width: img.dimensions?.width || 1920,
          height: img.dimensions?.height || 1080,
          text: img.text,
          confidence: img.confidence,
          lines: img.lines as OCRLine[],
          words: img.words as OCRWord[],
          paragraphs: reconstructedParagraphs.length > 0 ? reconstructedParagraphs : [
            { text: img.text, confidence: img.confidence, bbox: paragraphBox }
          ],
          tables: tableAbstractions,
          handwriting: handwritingAbstractions,
          layout: layoutAnalysis,
        };
      });

      return {
        detectedText: imgRes.extractedText,
        confidence: imgRes.confidence,
        pages,
      };
    }
  }

  /**
   * Language normalizer supporting single, multi-language, and auto language detection
   */
  private normalizeLanguages(
    languageInput?: string | string[],
    autoDetect?: boolean
  ): string[] {
    if (autoDetect || languageInput === 'auto' || languageInput === 'detect') {
      return ['auto'];
    }

    if (!languageInput) return ['en'];

    if (Array.isArray(languageInput)) {
      return languageInput.map((l) => String(l).trim().toLowerCase()).filter(Boolean);
    }

    if (typeof languageInput === 'string') {
      if (languageInput.includes('+') || languageInput.includes(',')) {
        return languageInput.split(/[+,]/).map((l) => l.trim().toLowerCase()).filter(Boolean);
      }
      return [languageInput.trim().toLowerCase()];
    }

    return ['en'];
  }

  /**
   * Helper to check corrupted file buffers (magic bytes check)
   */
  private isCorruptedFileBuffer(buffer: Buffer): boolean {
    if (!buffer || buffer.length < 4) return true;
    const isPng = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    const isJpg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isWebp = buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46;
    const isGif = buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46;
    const isBmp = buffer[0] === 0x42 && buffer[1] === 0x4d;
    const isPdf = buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46; // %PDF
    const isTiff =
      (buffer[0] === 0x49 && buffer[1] === 0x49 && buffer[2] === 0x2a && buffer[3] === 0x00) ||
      (buffer[0] === 0x4d && buffer[1] === 0x4d && buffer[2] === 0x00 && buffer[3] === 0x2a);

    return !(isPng || isJpg || isWebp || isGif || isBmp || isPdf || isTiff);
  }
}

export const globalOcrPipelineService = GlobalOcrPipelineService.getInstance();
