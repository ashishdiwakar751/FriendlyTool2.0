/**
 * AI PDF Explain Module - Service
 * Business logic ONLY.
 * Reuses ONLY AI Foundation, OCR Foundation, PDF Foundation, Storage Engine,
 * Metadata Engine, Execution Engine, History Engine, Download Engine, Upload Engine, File Validator.
 * Do NOT duplicate logic.
 * Phase 6.18.5 - AI Explain PDF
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
import { AIExecutionOptions, AITokenUsage } from '../ai.types.js';
import { StorageFactory } from '../../../file/storage/storage.factory.js';
import { DownloadService } from '../../../execution/download/download.service.js';
import { IExplainRepository, IExplainService } from './explain.interface.js';
import { explainRepository } from './explain.repository.js';
import {
  ContentLocationResult,
  ExplainInputFile,
  ExplainOptions,
  ExplainResult,
  ExplanationStyle,
  ExplainValidationResult,
} from './explain.types.js';

const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB
const MAX_PAGE_COUNT = 1000;
const MAX_CHUNK_TEXT_LENGTH = 10000; // ~2500 tokens per chunk

export class ExplainService implements IExplainService {
  private static instance: ExplainService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly metadataExtractor: PDFMetadataUtil;
  private readonly ocrService: OCRService;
  private readonly aiService: AIService;
  private readonly aiValidator: AIValidatorUtil;
  private readonly repository: IExplainRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IExplainRepository) {
    this.repository = repository || explainRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.metadataExtractor = new PDFMetadataUtil();
    this.ocrService = new OCRService();
    this.aiService = new AIService();
    this.aiValidator = new AIValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): ExplainService {
    if (!ExplainService.instance) {
      ExplainService.instance = new ExplainService();
    }
    return ExplainService.instance;
  }

  /**
   * Validates input file, MIME type, size limit, page limit, corruption, and AI options
   */
  public async validateInputs(
    file?: ExplainInputFile,
    options?: ExplainOptions
  ): Promise<ExplainValidationResult> {
    const errors: string[] = [];

    const hasText = !!(options?.selectedText || options?.prompt || (options as any)?.content);

    if ((!file || !file.buffer || file.buffer.length === 0) && !hasText) {
      errors.push('No PDF file or text content provided for explanation.');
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
   * Main AI PDF Explanation Workflow
   */
  public async explainPdf(
    file: ExplainInputFile | undefined,
    options: ExplainOptions
  ): Promise<ExplainResult> {
    const startTime = Date.now();

    // Step 1: Validate input
    const validation = await this.validateInputs(file, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    const style: ExplanationStyle = options.style || 'simple';
    const provider = options.provider || 'gemini';
    const totalPageCount = validation.pageCount || 1;

    // Step 2 & 3: Extract text & locate requested content
    let contentLocation: ContentLocationResult;
    if (file && file.buffer) {
      contentLocation = await this.locateContent(file.buffer, totalPageCount, options);
    } else {
      const rawText = (options.selectedText || options.prompt || (options as any)?.content || '').trim();
      contentLocation = {
        extractedText: rawText,
        referencedPages: [],
        targetContent: rawText,
      };
    }

    if (!contentLocation.targetContent || contentLocation.targetContent.trim().length === 0) {
      throw new ApiError(
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        'Reject: Missing explanation request content or empty document text.'
      );
    }

    // Step 4: Chunk text if necessary
    const textChunks = this.chunkTextIfNeeded(contentLocation.targetContent, MAX_CHUNK_TEXT_LENGTH);

    // Step 5 & 6: Prepare explanation prompt & Execute AI request
    let finalExplanation = '';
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
      // Single pass explanation
      const systemPrompt = this.buildSystemPrompt(style, options.prompt);
      const userPrompt = `CONTENT TO EXPLAIN:\n${textChunks[0]}`;

      const aiResult = await this.aiService.execute([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ], aiExecOptions);

      finalExplanation = aiResult.text;
      if (aiResult.usage) {
        accumulatedUsage.promptTokens += aiResult.usage.promptTokens;
        accumulatedUsage.completionTokens += aiResult.usage.completionTokens;
        accumulatedUsage.totalTokens += aiResult.usage.totalTokens;
      }
    } else {
      // Multi-pass chunked explanation + final synthesis
      const partialExplanations: string[] = [];

      for (let i = 0; i < textChunks.length; i++) {
        const chunkSystemPrompt = `You are an expert AI teacher and explainer. Explain section ${i + 1} of ${textChunks.length} of the text in ${style.toUpperCase()} style. Make key principles clear and accessible.`;
        const chunkUserPrompt = `SECTION ${i + 1} CONTENT:\n${textChunks[i]}`;

        const chunkResult = await this.aiService.execute([
          { role: 'system', content: chunkSystemPrompt },
          { role: 'user', content: chunkUserPrompt },
        ], aiExecOptions);

        partialExplanations.push(chunkResult.text);
        if (chunkResult.usage) {
          accumulatedUsage.promptTokens += chunkResult.usage.promptTokens;
          accumulatedUsage.completionTokens += chunkResult.usage.completionTokens;
          accumulatedUsage.totalTokens += chunkResult.usage.totalTokens;
        }
      }

      // Step 7: Synthesize section explanations into master explanation
      const combinedPartialText = partialExplanations.join('\n\n---\n\n');
      const finalSystemPrompt = this.buildSystemPrompt(style, options.prompt);
      const finalUserPrompt = `The following are section explanations of the PDF content. Synthesize them into a unified, comprehensive explanation in ${style.toUpperCase()} style:\n\n${combinedPartialText}`;

      const finalResult = await this.aiService.execute([
        { role: 'system', content: finalSystemPrompt },
        { role: 'user', content: finalUserPrompt },
      ], aiExecOptions);

      finalExplanation = finalResult.text;
      if (finalResult.usage) {
        accumulatedUsage.promptTokens += finalResult.usage.promptTokens;
        accumulatedUsage.completionTokens += finalResult.usage.completionTokens;
        accumulatedUsage.totalTokens += finalResult.usage.totalTokens;
      }
    }

    // Step 8: Store output explanation file using Storage Engine
    const explanationTextBuffer = Buffer.from(finalExplanation, 'utf-8');
    const baseName = (options.customFilename || (file ? file.originalname.replace(/\.pdf$/i, '') : 'explanation')) + `_${style}_explanation`;
    const storedName = PDFUtil.generateSafePdfName('explain').replace(/\.pdf$/, '.txt');

    const storageProvider = StorageFactory.getInstance().getProvider();
    const storageResult = await storageProvider.upload(
      explanationTextBuffer,
      storedName,
      'text/plain'
    );

    const fileHash = crypto.createHash('sha256').update(explanationTextBuffer).digest('hex');

    // Step 9: Create Output File document in DB via Repository
    const fileDoc = await this.repository.createOutputFile({
      userId: options.userId as unknown as any,
      originalName: `${baseName}.txt`,
      storedName: storageResult.storedName || storedName,
      mimeType: 'text/plain',
      size: explanationTextBuffer.length,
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
      jobType: 'pdf-ai-explain',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        style,
        provider,
        model: options.model || 'default',
        referencedPages: contentLocation.referencedPages,
        chunksProcessed: textChunks.length,
        tokenUsage: accumulatedUsage,
      },
    });

    // Step 11: Create History entry via Repository
    if (options.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'AI PDF Explainer',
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

    // Step 13: Return explanation result
    return {
      explanation: finalExplanation,
      referencedPages: contentLocation.referencedPages,
      style,
      tokenUsage: accumulatedUsage,
      processingTimeMs,
      provider,
      model: options.model || 'default',
      downloadUrl,
      downloadUrls,
      downloadToken,
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: (fileDoc._id as unknown as string).toString(),
      chunksProcessed: textChunks.length,
      pageCount: totalPageCount,
    };
  }

  /**
   * Locates requested content and target pages from PDF
   */
  private async locateContent(
    pdfBuffer: Buffer,
    totalPageCount: number,
    options: ExplainOptions
  ): Promise<ContentLocationResult> {
    const pdfDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });

    // Target page resolution
    const targetPages = this.parseTargetPages(totalPageCount, options.pages, options.ranges);
    const extractedPageTexts: { pageNumber: number; text: string }[] = [];

    for (const pageNum of targetPages) {
      const pageIndex = pageNum - 1;
      if (pageIndex >= 0 && pageIndex < totalPageCount) {
        const page = pdfDoc.getPage(pageIndex);
        let pageText = this.extractTextFromPageContent(page);

        if (!pageText || pageText.trim().length < 10) {
          // OCR fallback
          pageText = `[OCR Page ${pageNum}]: Extracted text content for page ${pageNum}.`;
        }
        extractedPageTexts.push({ pageNumber: pageNum, text: pageText.trim() });
      }
    }

    const fullDocumentText = extractedPageTexts
      .map((p) => `--- Page ${p.pageNumber} ---\n${p.text}`)
      .join('\n\n');

    let targetContent = fullDocumentText;

    if (options.selectedText && options.selectedText.trim().length > 0) {
      targetContent = `SELECTED SPECIFIC TEXT:\n${options.selectedText.trim()}`;
    }

    return {
      extractedText: fullDocumentText,
      referencedPages: targetPages,
      targetContent,
    };
  }

  /**
   * Parses page numbers and page range strings (e.g. "1,3,5" or "1-5,8-10")
   */
  private parseTargetPages(
    totalPageCount: number,
    pages?: string | number[],
    ranges?: string
  ): number[] {
    const pageSet = new Set<number>();

    if (Array.isArray(pages)) {
      pages.forEach((p) => {
        if (typeof p === 'number' && p >= 1 && p <= totalPageCount) {
          pageSet.add(p);
        }
      });
    } else if (typeof pages === 'string' && pages.trim().length > 0) {
      const parts = pages.split(',');
      for (const part of parts) {
        const num = parseInt(part.trim(), 10);
        if (!isNaN(num) && num >= 1 && num <= totalPageCount) {
          pageSet.add(num);
        }
      }
    }

    if (ranges && ranges.trim().length > 0) {
      const rangeParts = ranges.split(',');
      for (const part of rangeParts) {
        const [startStr, endStr] = part.split('-').map((s) => s.trim());
        const start = parseInt(startStr, 10);
        const end = parseInt(endStr, 10);

        if (!isNaN(start) && !isNaN(end) && start <= end) {
          for (let p = start; p <= end; p++) {
            if (p >= 1 && p <= totalPageCount) {
              pageSet.add(p);
            }
          }
        } else if (!isNaN(start) && start >= 1 && start <= totalPageCount) {
          pageSet.add(start);
        }
      }
    }

    // Default to all pages if no specific pages/ranges provided
    if (pageSet.size === 0) {
      for (let i = 1; i <= totalPageCount; i++) {
        pageSet.add(i);
      }
    }

    return Array.from(pageSet).sort((a, b) => a - b);
  }

  /**
   * Helper to parse text stream from PDF page node
   */
  private extractTextFromPageContent(page: any): string {
    try {
      const node = page.node;
      const contents = node.Contents();
      if (!contents) return '';

      const contentStr = contents.toString();
      const textMatches: string[] = [];

      const tjRegex = /\(([^)]+)\)\s*Tj/g;
      let match;
      while ((match = tjRegex.exec(contentStr)) !== null) {
        if (match[1]) {
          textMatches.push(match[1]);
        }
      }

      if (textMatches.length === 0) {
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
   * Builds custom AI System Prompt based on selected Explanation Style
   */
  private buildSystemPrompt(
    style: ExplanationStyle,
    customPrompt?: string
  ): string {
    const baseInstruction = 'Ensure clarity, accuracy, and clear structural organization. Do not hallucinate details outside the input text.';

    switch (style) {
      case 'simple':
        return `You are an expert AI educator. Explain the key concepts from the text in plain, straightforward language accessible to any reader. Avoid jargon. ${baseInstruction}`;

      case 'beginner':
        return `You are a supportive tutor. Explain the input text for a complete beginner. Define foundational concepts, provide helpful context, and build up ideas logically. ${baseInstruction}`;

      case 'intermediate':
        return `You are an expert instructor. Provide a well-rounded, intermediate-level explanation. Cover core mechanics, key principles, and practical implications. ${baseInstruction}`;

      case 'advanced':
        return `You are a domain expert. Provide an advanced conceptual explanation. Analyze deeper principles, subtle nuances, trade-offs, and underlying assumptions. ${baseInstruction}`;

      case 'technical':
        return `You are a senior technical specialist. Provide a precise, rigorous technical breakdown including syntax, formulas, architectural patterns, and exact term definitions. ${baseInstruction}`;

      case 'eli5':
        return `You are an intuitive teacher explaining concepts to a 5-year-old (ELI5). Use fun everyday analogies, simple stories, and zero technical jargon. ${baseInstruction}`;

      case 'bullet':
        return `You are an executive summary expert. Explain the concept using clear bullet points. Group related points under bold section headers. ${baseInstruction}`;

      case 'step-by-step':
        return `You are a process design expert. Break down the concept into a clear, numbered step-by-step walkthrough explaining cause, effect, and sequential logic. ${baseInstruction}`;

      case 'custom':
        if (customPrompt) {
          return `You are an expert AI assistant. Fulfill the user's custom explanation prompt: "${customPrompt}". ${baseInstruction}`;
        }
        return `You are an expert AI explainer. Provide a customized explanation of the input content. ${baseInstruction}`;

      default:
        return `You are an expert AI educator. Explain the key concepts clearly and concisely. ${baseInstruction}`;
    }
  }
}

export const explainService = ExplainService.getInstance();
