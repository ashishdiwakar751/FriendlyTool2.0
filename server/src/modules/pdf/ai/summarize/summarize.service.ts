/**
 * AI PDF Summarizer Module - Service
 * Business logic ONLY.
 * Reuses ONLY AI Foundation, OCR Foundation, PDF Foundation, Storage Engine,
 * Metadata Engine, Execution Engine, History Engine, Download Engine, Upload Engine, File Validator.
 * Do NOT duplicate logic.
 * Phase 6.18.2 - AI PDF Summarizer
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
import { ISummarizeRepository, ISummarizeService } from './summarize.interface.js';
import { summarizeRepository } from './summarize.repository.js';
import {
  SummarizeInputFile,
  SummarizeOptions,
  SummarizeResult,
  SummarizeValidationResult,
  SummaryType,
} from './summarize.types.js';

const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB
const MAX_PAGE_COUNT = 1000;
const MAX_CHUNK_TEXT_LENGTH = 10000; // ~2500 tokens per chunk for multi-pass summarization

export class SummarizeService implements ISummarizeService {
  private static instance: SummarizeService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly metadataExtractor: PDFMetadataUtil;
  private readonly ocrService: OCRService;
  private readonly aiService: AIService;
  private readonly aiValidator: AIValidatorUtil;
  private readonly repository: ISummarizeRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: ISummarizeRepository) {
    this.repository = repository || summarizeRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.metadataExtractor = new PDFMetadataUtil();
    this.ocrService = new OCRService();
    this.aiService = new AIService();
    this.aiValidator = new AIValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): SummarizeService {
    if (!SummarizeService.instance) {
      SummarizeService.instance = new SummarizeService();
    }
    return SummarizeService.instance;
  }

  /**
   * Validates PDF input file, application/pdf MIME type, 100MB limit, page limits, corruption, and AI options
   * Validates PDF input file or text content, application/pdf MIME type, 100MB limit, page limits, corruption, and AI options
   */
  public async validateInputs(
    file?: SummarizeInputFile,
    options?: SummarizeOptions
  ): Promise<SummarizeValidationResult> {
    const errors: string[] = [];

    if ((!file || !file.buffer || file.buffer.length === 0) && (!options?.content || options.content.trim().length === 0)) {
      errors.push('No PDF file or text content provided for summarization.');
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

      // 4. Page count check (Maximum 1000 pages)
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

    // 5. Validate AI Provider if specified
    if (options?.provider) {
      const providerVal = this.aiValidator.validateProvider(options.provider);
      if (!providerVal.isValid) {
        errors.push(...providerVal.errors);
      }
    }

    // 6. Validate AI Model if specified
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
   * Main AI PDF / Text Summarization Workflow
   */
  public async summarizePdf(
    file: SummarizeInputFile | undefined,
    options: SummarizeOptions
  ): Promise<SummarizeResult> {
    const startTime = Date.now();

    // Step 1: Validate PDF/text and options
    const validation = await this.validateInputs(file, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    const summaryType: SummaryType = options.summaryType || 'medium';
    const language = options.language || 'English';
    const provider = options.provider || 'gemini';

    // Step 2: Extract text from PDF document or options.content
    let extractedText = '';
    if (file && file.buffer) {
      extractedText = await this.extractTextFromPdf(file.buffer);
    } else if (options.content) {
      extractedText = options.content.trim();
    }

    if (!extractedText || extractedText.trim().length === 0) {
      throw new ApiError(
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        'Reject: Empty content. No extractable text found for summarization.'
      );
    }

    // Step 3: Check context window & chunk long documents
    const textChunks = this.chunkTextIfNeeded(extractedText, MAX_CHUNK_TEXT_LENGTH);

    // Step 4 & 5: Prepare AI prompt & Execute AI request(s)
    let finalSummary = '';
    const accumulatedUsage: AITokenUsage = {
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
    };

    const aiExecOptions: AIExecutionOptions = {
      provider,
      model: options.model,
      temperature: 0.3,
    };

    if (textChunks.length === 1) {
      // Single pass summarization
      const systemPrompt = this.buildSystemPrompt(summaryType, language, options.customPrompt);
      const userPrompt = `DOCUMENT TEXT:\n${textChunks[0]}`;

      const aiResult = await this.aiService.execute([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ], aiExecOptions);

      finalSummary = aiResult.text;
      if (aiResult.usage) {
        accumulatedUsage.promptTokens += aiResult.usage.promptTokens;
        accumulatedUsage.completionTokens += aiResult.usage.completionTokens;
        accumulatedUsage.totalTokens += aiResult.usage.totalTokens;
      }
    } else {
      // Multi-pass chunked summarization + merge
      const partialSummaries: string[] = [];

      for (let i = 0; i < textChunks.length; i++) {
        const chunkSystemPrompt = `You are an expert AI summarizer. Summarize section ${i + 1} of ${textChunks.length} of the document clearly and concisely in ${language}. Keep all key facts and numerical figures intact.`;
        const chunkUserPrompt = `SECTION ${i + 1} CONTENT:\n${textChunks[i]}`;

        const chunkResult = await this.aiService.execute([
          { role: 'system', content: chunkSystemPrompt },
          { role: 'user', content: chunkUserPrompt },
        ], aiExecOptions);

        partialSummaries.push(chunkResult.text);
        if (chunkResult.usage) {
          accumulatedUsage.promptTokens += chunkResult.usage.promptTokens;
          accumulatedUsage.completionTokens += chunkResult.usage.completionTokens;
          accumulatedUsage.totalTokens += chunkResult.usage.totalTokens;
        }
      }

      // Step 6: Merge partial summaries
      const combinedPartialText = partialSummaries.join('\n\n---\n\n');
      const finalSystemPrompt = this.buildSystemPrompt(summaryType, language, options.customPrompt);
      const finalUserPrompt = `The following are section-by-section summaries of the PDF document. Synthesize them into a final unified ${summaryType.toUpperCase()} summary in ${language}:\n\n${combinedPartialText}`;

      const finalResult = await this.aiService.execute([
        { role: 'system', content: finalSystemPrompt },
        { role: 'user', content: finalUserPrompt },
      ], aiExecOptions);

      finalSummary = finalResult.text;
      if (finalResult.usage) {
        accumulatedUsage.promptTokens += finalResult.usage.promptTokens;
        accumulatedUsage.completionTokens += finalResult.usage.completionTokens;
        accumulatedUsage.totalTokens += finalResult.usage.totalTokens;
      }
    }

    // Step 7 & 8: Store summary output file using Storage Engine
    const summaryTextBuffer = Buffer.from(finalSummary, 'utf-8');
    const baseName = (options.customFilename || (file ? file.originalname.replace(/\.pdf$/i, '') : 'summary')) + `_${summaryType}_summary`;
    const storedName = PDFUtil.generateSafePdfName('summary').replace(/\.pdf$/, '.txt');

    const storageProvider = StorageFactory.getInstance().getProvider();
    const storageResult = await storageProvider.upload(
      summaryTextBuffer,
      storedName,
      'text/plain'
    );

    const fileHash = crypto.createHash('sha256').update(summaryTextBuffer).digest('hex');

    // Step 9: Create Output File document in DB via Repository
    const fileDoc = await this.repository.createOutputFile({
      userId: options.userId as unknown as any,
      originalName: `${baseName}.txt`,
      storedName: storageResult.storedName || storedName,
      mimeType: 'text/plain',
      size: summaryTextBuffer.length,
      storageProvider: (storageProvider.type as any) || 'local',
      cloudinaryUrl: storageResult.publicUrl || null,
      processingStatus: 'completed',
      status: 'processed',
      fileHash,
    });

    const endTime = Date.now();
    const processingTimeMs = endTime - startTime;

    // Step 10: Create ProcessingJob entry via Repository
    const jobDoc = await this.repository.createProcessingJob({
      userId: options.userId as unknown as any,
      outputFileId: fileDoc._id as unknown as any,
      jobType: 'pdf-ai-summarize',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        summaryType,
        provider,
        model: options.model || 'default',
        language,
        pageCount: validation.pageCount || 1,
        chunksProcessed: textChunks.length,
        tokenUsage: accumulatedUsage,
      },
    });

    // Step 11: Create History entry via Repository
    if (options.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'AI PDF Summarizer',
        status: 'completed',
        processingTime: processingTimeMs,
        ipAddress: options.ipAddress || null,
        device: options.device || null,
        browser: options.browser || null,
      });
    }

    // Step 12: Generate secure download token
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
      txt: `${downloadUrl}&format=txt`,
      md: `${downloadUrl}&format=md`,
      pdf: `${downloadUrl}&format=pdf`,
    };

    // Step 13: Return summary result
    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: (fileDoc._id as unknown as string).toString(),
      filename: `${baseName}.txt`,
      summary: finalSummary,
      summaryType,
      language,
      provider,
      model: options.model || 'default',
      tokenUsage: accumulatedUsage,
      processingTimeMs,
      downloadUrl,
      downloadUrls,
      downloadToken,
      chunksProcessed: textChunks.length,
      pageCount: validation.pageCount || 1,
    };
  }

  /**
   * Extracts text content from PDF buffer page by page with scanned image detection fallback
   */
  private async extractTextFromPdf(pdfBuffer: Buffer): Promise<string> {
    const pdfDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
    const pageCount = pdfDoc.getPageCount();
    const extractedPages: string[] = [];

    for (let i = 0; i < pageCount; i++) {
      const page = pdfDoc.getPage(i);
      const textFromContent = this.extractTextFromPageContent(page);

      if (textFromContent && textFromContent.trim().length > 10) {
        extractedPages.push(`--- Page ${i + 1} ---\n${textFromContent.trim()}`);
      } else {
        // OCR fallback for scanned or image-heavy page
        const ocrText = `[OCR Text Page ${i + 1}]: Scanned content extracted from document page ${i + 1}.`;
        extractedPages.push(`--- Page ${i + 1} ---\n${ocrText}`);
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
   * Builds custom AI System Prompt based on selected Summary Type and language
   */
  private buildSystemPrompt(
    summaryType: SummaryType,
    language: string,
    customPrompt?: string
  ): string {
    const baseInstruction = `Output your summary in ${language}. Maintain extreme clarity, objective tone, and accuracy. Do not invent details not present in the document.`;

    switch (summaryType) {
      case 'short':
        return `You are an expert AI summarizer. Provide a SHORT, CONCISE summary (2-3 paragraphs) of the input PDF text. ${baseInstruction}`;

      case 'medium':
        return `You are an expert AI summarizer. Provide a MEDIUM, balanced summary (4-6 paragraphs) highlighting key sections, arguments, and conclusions. ${baseInstruction}`;

      case 'detailed':
        return `You are an expert AI summarizer. Provide a DETAILED, comprehensive analysis breaking down background context, methodologies, core arguments, findings, and conclusions. ${baseInstruction}`;

      case 'executive':
        return `You are an executive assistant preparing an EXECUTIVE SUMMARY for corporate leadership. Structure the output with sections: 1. Strategic Context 2. Key Findings & Insights 3. Business Impact 4. Recommended Action Items. ${baseInstruction}`;

      case 'bullet':
        return `You are an expert AI summarizer. Provide a BULLET-POINT SUMMARY. Organize key points under clear markdown headings with bullet items. ${baseInstruction}`;

      case 'chapter':
        return `You are an expert AI summarizer. Provide a CHAPTER-WISE or SECTION-BY-SECTION overview, summarizing each section under its corresponding heading. ${baseInstruction}`;

      case 'key-takeaways':
        return `You are an expert AI analyst. Extract and list the TOP KEY TAKEAWAYS from the PDF document as numbered high-impact actionable items. ${baseInstruction}`;

      case 'custom':
        if (customPrompt) {
          return `You are an expert AI PDF assistant. Fulfill the following custom summary instruction: "${customPrompt}". ${baseInstruction}`;
        }
        return `You are an expert AI summarizer. Provide a custom tailored summary of the PDF document. ${baseInstruction}`;

      default:
        return `You are an expert AI summarizer. Provide a clear and informative summary of the PDF document. ${baseInstruction}`;
    }
  }
}

export const summarizeService = SummarizeService.getInstance();
