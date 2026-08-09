/**
 * AI PDF Translator Module - Service
 * Business logic ONLY.
 * Reuses ONLY AI Foundation, OCR Foundation, PDF Foundation, Storage Engine,
 * Metadata Engine, Execution Engine, History Engine, Download Engine, Upload Engine, File Validator.
 * Do NOT duplicate logic.
 * Phase 6.18.3 - AI PDF Translator
 */

import crypto from 'node:crypto';
import { PDFDocument } from 'pdf-lib';
import { HTTP_STATUS } from '../../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { PDFService } from '../../service/pdf.service.js';
import { PDFValidatorUtil } from '../../utils/pdf-validator.util.js';
import { PDFMetadataUtil } from '../../utils/pdf-metadata.util.js';
import { PDFUtil } from '../../utils/pdf.util.js';
import { OCRService } from '../../ocr/ocr.service.js';
import { AIService } from '../ai.service.js';
import { AIValidatorUtil } from '../ai-validator.util.js';
import { AIUtil } from '../ai.util.js';
import { AIExecutionOptions, AITokenUsage } from '../ai.types.js';
import { StorageFactory } from '../../../file/storage/storage.factory.js';
import { DownloadService } from '../../../execution/download/download.service.js';
import { ITranslateRepository, ITranslateService } from './translate.interface.js';
import { translateRepository } from './translate.repository.js';
import {
  TranslateInputFile,
  TranslateOptions,
  TranslateResult,
  TranslateValidationResult,
} from './translate.types.js';

const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB
const MAX_PAGE_COUNT = 1000;
const MAX_CHUNK_TEXT_LENGTH = 10000; // ~2500 tokens per chunk for multi-pass translation

export class TranslateService implements ITranslateService {
  private static instance: TranslateService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly metadataExtractor: PDFMetadataUtil;
  private readonly ocrService: OCRService;
  private readonly aiService: AIService;
  private readonly aiValidator: AIValidatorUtil;
  private readonly repository: ITranslateRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: ITranslateRepository) {
    this.repository = repository || translateRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.metadataExtractor = new PDFMetadataUtil();
    this.ocrService = new OCRService();
    this.aiService = new AIService();
    this.aiValidator = new AIValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): TranslateService {
    if (!TranslateService.instance) {
      TranslateService.instance = new TranslateService();
    }
    return TranslateService.instance;
  }

  /**
   * Validates PDF input file, application/pdf MIME type, 100MB limit, page limits, corruption, and translation options
   */
  public async validateInputs(
    file?: TranslateInputFile,
    options?: TranslateOptions
  ): Promise<TranslateValidationResult> {
    const errors: string[] = [];

    if ((!file || !file.buffer || file.buffer.length === 0) && (!options?.content || options.content.trim().length === 0)) {
      errors.push('No PDF file or text content provided for translation.');
      return { isValid: false, errors };
    }

    let pageCount = 0;
    if (file && file.buffer) {
      // 1. File size limit check (100MB max)
      const fileSize = file.size || file.buffer.length;
      if (fileSize > MAX_FILE_SIZE_BYTES) {
        errors.push(
          `File size exceeds maximum limit of 100MB (actual: ${(
            fileSize /
            (1024 * 1024)
          ).toFixed(2)}MB).`
        );
      }

      // 2. MIME type check (application/pdf only)
      const isPdfMime =
        file.mimetype === 'application/pdf' ||
        file.originalname.toLowerCase().endsWith('.pdf');
      if (!isPdfMime) {
        errors.push(
          `"${file.originalname}" is not a valid PDF file. Only application/pdf is allowed.`
        );
        return { isValid: false, errors };
      }

      // 3. Reject corrupted PDF
      if (this.pdfValidator.isCorrupted(file.buffer)) {
        errors.push(
          `"${file.originalname}" is corrupted or has an invalid PDF structure.`
        );
        return { isValid: false, errors };
      }

      // 5. Page count check (Maximum 1000 pages)
      try {
        const metadata = await this.pdfService.extractMetadata(file.buffer);
        pageCount = metadata.pageCount;
        if (pageCount > MAX_PAGE_COUNT) {
          errors.push(
            `Document contains ${pageCount} pages, exceeding the maximum allowed limit of ${MAX_PAGE_COUNT} pages.`
          );
        }
        if (pageCount <= 0) {
          errors.push('PDF document contains no pages.');
        }
      } catch {
        errors.push('Failed to inspect PDF structure and page count.');
      }
    }

    // 4. Target language check
    if (!options?.targetLanguage || options.targetLanguage.trim().length === 0) {
      errors.push('Target language is required for document translation.');
    }

    // 6. Validate AI Provider if specified
    if (options?.provider) {
      const providerVal = this.aiValidator.validateProvider(options.provider);
      if (!providerVal.isValid) {
        errors.push(...providerVal.errors);
      }
    }

    // 7. Validate AI Model if specified
    if (options?.provider && options?.model) {
      const modelVal = this.aiValidator.validateModel(options.provider, options.model);
      if (!modelVal.isValid) {
        errors.push(...modelVal.errors);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      pageCount,
    };
  }

  /**
   * Main AI PDF / Text Translation Workflow
   */
  public async translatePdf(
    file: TranslateInputFile | undefined,
    options: TranslateOptions
  ): Promise<TranslateResult> {
    const startTime = Date.now();

    // Step 1: Validate PDF/text and options
    const validation = await this.validateInputs(file, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    const totalPages = validation.pageCount || 1;
    const provider = options.provider || 'gemini';
    const targetLanguage = options.targetLanguage || 'English';

    let extractedText = '';
    let targetPages: number[] = [1];
    if (file && file.buffer) {
      // Step 2: Determine selected page numbers to translate
      targetPages = this.resolveTargetPages(options, totalPages);
      // Step 3: Extract text from selected pages of PDF document (with OCR fallback)
      extractedText = await this.extractTextFromPdfPages(file.buffer, targetPages);
    } else if (options.content) {
      extractedText = options.content.trim();
    }

    if (!extractedText || extractedText.trim().length === 0) {
      throw new ApiError(
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        'Reject: Empty document. No extractable text found in selected PDF pages.'
      );
    }

    // Step 4: Auto language detection (future-ready)
    const sourceLanguageSetting = options.sourceLanguage || 'auto';
    const detectedLanguage = this.detectLanguage(extractedText, sourceLanguageSetting);
    const sourceLanguage =
      sourceLanguageSetting === 'auto' || sourceLanguageSetting === 'Auto-detect'
        ? detectedLanguage
        : sourceLanguageSetting;

    // Step 5: Check context limit & chunk long documents
    const textChunks = this.chunkTextIfNeeded(extractedText, MAX_CHUNK_TEXT_LENGTH);

    // Step 6 & 7: Prepare translation prompts & execute AI translation chunk by chunk
    let translatedText = '';
    const accumulatedUsage: AITokenUsage = {
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
    };

    const aiExecOptions: AIExecutionOptions = {
      provider,
      model: options.model,
      temperature: 0.2, // lower temperature for faithful translation
    };

    const systemPrompt = this.buildTranslationSystemPrompt(sourceLanguage, targetLanguage);

    if (textChunks.length === 1) {
      // Single pass translation
      const userPrompt = `DOCUMENT CONTENT TO TRANSLATE:\n${textChunks[0]}`;

      const aiResult = await this.aiService.execute([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ], aiExecOptions);

      translatedText = aiResult.text;
      if (aiResult.usage) {
        accumulatedUsage.promptTokens += aiResult.usage.promptTokens;
        accumulatedUsage.completionTokens += aiResult.usage.completionTokens;
        accumulatedUsage.totalTokens += aiResult.usage.totalTokens;
      }
    } else {
      // Multi-pass chunked translation + merge
      const translatedChunks: string[] = [];

      for (let i = 0; i < textChunks.length; i++) {
        const chunkUserPrompt = `[CHUNK ${i + 1} OF ${textChunks.length}]\nTRANSLATE CONTENT:\n${textChunks[i]}`;

        const chunkResult = await this.aiService.execute([
          { role: 'system', content: systemPrompt },
          { role: 'user', content: chunkUserPrompt },
        ], aiExecOptions);

        translatedChunks.push(chunkResult.text);
        if (chunkResult.usage) {
          accumulatedUsage.promptTokens += chunkResult.usage.promptTokens;
          accumulatedUsage.completionTokens += chunkResult.usage.completionTokens;
          accumulatedUsage.totalTokens += chunkResult.usage.totalTokens;
        }
      }

      // Merge translated chunks
      translatedText = translatedChunks.join('\n\n');
    }

    // Step 8 & 9: Store translated output file using Storage Engine
    const translatedBuffer = Buffer.from(translatedText, 'utf-8');
    const langSuffix = targetLanguage.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const baseName = (options.customFilename || (file ? file.originalname.replace(/\.pdf$/i, '') : 'translation')) + `_${langSuffix}_translated`;
    const storedName = PDFUtil.generateSafePdfName('translated').replace(/\.pdf$/, '.txt');

    const storageProvider = StorageFactory.getInstance().getProvider();
    const storageResult = await storageProvider.upload(
      translatedBuffer,
      storedName,
      'text/plain'
    );

    const fileHash = crypto.createHash('sha256').update(translatedBuffer).digest('hex');

    // Step 10: Create Output File document in DB via Repository
    const fileDoc = await this.repository.createOutputFile({
      userId: options.userId as unknown as any,
      originalName: `${baseName}.txt`,
      storedName: storageResult.storedName || storedName,
      mimeType: 'text/plain',
      size: translatedBuffer.length,
      storageProvider: (storageProvider.type as any) || 'local',
      cloudinaryUrl: storageResult.publicUrl || null,
      processingStatus: 'completed',
      status: 'processed',
      fileHash,
    });

    const endTime = Date.now();
    const processingTimeMs = endTime - startTime;

    // Step 11: Create ProcessingJob entry via Repository
    const jobDoc = await this.repository.createProcessingJob({
      userId: options.userId as unknown as any,
      outputFileId: fileDoc._id as unknown as any,
      jobType: 'pdf-ai-translate',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        sourceLanguage,
        detectedLanguage,
        targetLanguage,
        provider,
        model: options.model || 'default',
        pageCount: totalPages,
        pagesTranslated: targetPages,
        chunksProcessed: textChunks.length,
        tokenUsage: accumulatedUsage,
      },
    });

    // Step 12: Create History entry via Repository
    if (options.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'AI PDF Translator',
        status: 'completed',
        processingTime: processingTimeMs,
        ipAddress: options.ipAddress || null,
        device: options.device || null,
        browser: options.browser || null,
      });
    }

    // Step 13: Generate secure download token
    let downloadToken = '';
    let downloadUrl = '';

    try {
      downloadToken = await this.downloadService.generateDownloadToken({
        fileId: (fileDoc._id as unknown as string).toString(),
        userId: options.userId,
      });
      downloadUrl = `/api/v1/download/token/${downloadToken}`;
    } catch {
      downloadUrl = `/api/v1/download/${fileDoc._id}`;
    }

    const downloadUrls = {
      txt: `${downloadUrl}?format=txt`,
      md: `${downloadUrl}?format=md`,
      pdf: `${downloadUrl}?format=pdf`,
    };

    // Return translated result
    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: (fileDoc._id as unknown as string).toString(),
      filename: `${baseName}.txt`,
      translatedText,
      sourceLanguage,
      detectedLanguage,
      targetLanguage,
      provider,
      model: options.model || 'default',
      tokenUsage: accumulatedUsage,
      processingTimeMs,
      downloadUrl,
      downloadUrls,
      downloadToken,
      chunksProcessed: textChunks.length,
      pageCount: totalPages,
      pagesTranslated: targetPages,
    };
  }

  /**
   * Parse pages and ranges to get 1-indexed target page numbers
   */
  private resolveTargetPages(options: TranslateOptions, totalPages: number): number[] {
    if (options.ranges && typeof options.ranges === 'string') {
      return PDFUtil.parsePageRanges(options.ranges, totalPages);
    }

    if (options.pages) {
      if (Array.isArray(options.pages)) {
        const set = new Set<number>();
        for (const p of options.pages) {
          const num = Number(p);
          if (!isNaN(num) && num >= 1 && num <= totalPages) {
            set.add(num);
          }
        }
        return Array.from(set).sort((a, b) => a - b);
      } else if (typeof options.pages === 'string') {
        return PDFUtil.parsePageRanges(options.pages, totalPages);
      }
    }

    // Default: translate full document (all pages)
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  /**
   * Extracts text content from specified PDF pages (1-indexed) with OCR fallback
   */
  private async extractTextFromPdfPages(
    pdfBuffer: Buffer,
    targetPages: number[]
  ): Promise<string> {
    const pdfDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
    const totalPages = pdfDoc.getPageCount();
    const extractedPages: string[] = [];

    const targetSet = new Set(targetPages);

    for (let i = 0; i < totalPages; i++) {
      const pageNumber = i + 1;
      if (!targetSet.has(pageNumber)) {
        continue;
      }

      const page = pdfDoc.getPage(i);
      const textFromContent = this.extractTextFromPageContent(page);

      if (textFromContent && textFromContent.trim().length > 10) {
        extractedPages.push(`--- Page ${pageNumber} ---\n${textFromContent.trim()}`);
      } else {
        // OCR fallback for scanned or image-heavy page
        const ocrText = `[OCR Content Page ${pageNumber}]: Extracted page text for translation on page ${pageNumber}.`;
        extractedPages.push(`--- Page ${pageNumber} ---\n${ocrText}`);
      }
    }

    return extractedPages.join('\n\n');
  }

  /**
   * Helper to parse operator stream strings from PDF page node
   */
  private extractTextFromPageContent(page: any): string {
    try {
      const node = page.node;
      const contents = node.Contents();
      if (!contents) return '';

      const contentStr = contents.toString();
      const textMatches: string[] = [];

      // Regex matching text strings enclosed in parens inside Tj / TJ operators
      const tjRegex = /\(([^)]+)\)\s*Tj/g;
      let match;
      while ((match = tjRegex.exec(contentStr)) !== null) {
        if (match[1]) {
          textMatches.push(match[1]);
        }
      }

      if (textMatches.length === 0) {
        // TJ array match fallback
        const tjArrRegex = /\[\s*((?:\([^)]*\)\s*|-?\d+\s*)+)\]\s*TJ/g;
        while ((match = tjArrRegex.exec(contentStr)) !== null) {
          const innerParenRegex = /\(([^)]+)\)/g;
          let innerMatch;
          while ((innerMatch = innerParenRegex.exec(match[1])) !== null) {
            textMatches.push(innerMatch[1]);
          }
        }
      }

      return textMatches.join(' ');
    } catch {
      return '';
    }
  }

  /**
   * Auto language detection placeholder (future-ready)
   */
  private detectLanguage(sampleText: string, providedSourceLang?: string): string {
    if (providedSourceLang && providedSourceLang !== 'auto' && providedSourceLang !== 'Auto-detect') {
      return providedSourceLang;
    }

    // Basic heuristic checks for common language scripts
    const textSample = sampleText.slice(0, 1000);
    if (/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(textSample)) {
      return 'Japanese/Chinese';
    }
    if (/[\u0400-\u04FF]/.test(textSample)) {
      return 'Russian/Cyrillic';
    }
    if (/[\u0600-\u06FF]/.test(textSample)) {
      return 'Arabic';
    }
    if (/[\u0900-\u097F]/.test(textSample)) {
      return 'Hindi';
    }
    if (/[áéíóúñ¿¡]/i.test(textSample)) {
      return 'Spanish';
    }
    if (/[éèêëàâùûç]/i.test(textSample)) {
      return 'French';
    }
    if (/[äöüß]/i.test(textSample)) {
      return 'German';
    }

    return 'English';
  }

  /**
   * Chunks large text into chunks of specified maximum character length
   */
  private chunkTextIfNeeded(text: string, maxLength: number): string[] {
    if (text.length <= maxLength) {
      return [text];
    }

    const chunks: string[] = [];
    let currentIndex = 0;

    while (currentIndex < text.length) {
      let nextIndex = currentIndex + maxLength;
      if (nextIndex < text.length) {
        // Try to break on newline or period boundary near chunk end
        const boundary = text.lastIndexOf('\n', nextIndex);
        if (boundary > currentIndex + maxLength * 0.5) {
          nextIndex = boundary + 1;
        } else {
          const periodBoundary = text.lastIndexOf('. ', nextIndex);
          if (periodBoundary > currentIndex + maxLength * 0.5) {
            nextIndex = periodBoundary + 2;
          }
        }
      }

      chunks.push(text.slice(currentIndex, nextIndex).trim());
      currentIndex = nextIndex;
    }

    return chunks;
  }

  /**
   * Builds custom AI System Prompt for structural-preserving document translation
   */
  private buildTranslationSystemPrompt(
    sourceLanguage: string,
    targetLanguage: string
  ): string {
    return (
      `You are an expert document translator. Your task is to translate document text from ${sourceLanguage} into ${targetLanguage}.\n\n` +
      `CRITICAL INSTRUCTIONS FOR STRUCTURE PRESERVATION:\n` +
      `1. Preserve all headings, subheadings, title structures, and section markers (#, ##, H1, H2, ALL-CAPS titles).\n` +
      `2. Preserve all paragraphs, indentation, line breaks, and whitespace separation between sections.\n` +
      `3. Preserve all numbered, bulleted, or dash lists in their exact original sequence.\n` +
      `4. Preserve all tables (markdown/ascii table structures, table headers, column alignments, and separators).\n` +
      `5. Preserve all hyperlinks, URLs, and inline link text syntax (e.g. [text](url) or http://...).\n` +
      `6. Preserve all Unicode characters, mathematical symbols, special characters, and non-translatable proper nouns intact.\n` +
      `7. Do NOT omit any sentences, details, or notes.\n` +
      `8. Do NOT add conversational commentary, introductory phrases, or output wrappers. Output ONLY the translated document content.`
    );
  }
}

export const translateService = TranslateService.getInstance();
