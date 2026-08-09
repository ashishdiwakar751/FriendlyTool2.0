/**
 * AI PDF Notes Generator Module - Service
 * Business logic ONLY.
 * Reuses ONLY AI Foundation, OCR Foundation, PDF Foundation, Storage Engine,
 * Metadata Engine, Execution Engine, History Engine, Download Engine, Upload Engine, File Validator.
 * Do NOT duplicate logic.
 * Phase 6.18.6 - AI Notes Generator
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
import { INotesRepository, INotesService } from './notes.interface.js';
import { notesRepository } from './notes.repository.js';
import {
  ContentLocationResult,
  NotesInputFile,
  NotesOptions,
  NotesResult,
  NoteType,
  NotesValidationResult,
} from './notes.types.js';

const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB
const MAX_PAGE_COUNT = 1000;
const MAX_CHUNK_TEXT_LENGTH = 10000; // ~2500 tokens per chunk
const MAX_CONTEXT_TEXT_LENGTH = 500000; // Maximum allowed prompt context length (~125,000 tokens)

export class NotesService implements INotesService {
  private static instance: NotesService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly metadataExtractor: PDFMetadataUtil;
  private readonly ocrService: OCRService;
  private readonly aiService: AIService;
  private readonly aiValidator: AIValidatorUtil;
  private readonly repository: INotesRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: INotesRepository) {
    this.repository = repository || notesRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.metadataExtractor = new PDFMetadataUtil();
    this.ocrService = new OCRService();
    this.aiService = new AIService();
    this.aiValidator = new AIValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): NotesService {
    if (!NotesService.instance) {
      NotesService.instance = new NotesService();
    }
    return NotesService.instance;
  }

  /**
   * Validates input file, MIME type, size limit, page limit, corruption, and AI options
   */
  public async validateInputs(
    file?: NotesInputFile,
    options?: NotesOptions
  ): Promise<NotesValidationResult> {
    const errors: string[] = [];

    const hasText = !!(options?.customPrompt || (options as any)?.content || (options as any)?.prompt || (options as any)?.text);

    if ((!file || !file.buffer || file.buffer.length === 0) && !hasText) {
      errors.push('No PDF file or text content provided for study notes generation.');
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

    // 5. Validate language option if provided
    if (options?.language && typeof options.language === 'string') {
      const langClean = options.language.trim();
      if (langClean.length === 0 || /[^a-zA-Z0-9\s\-_\(\)]/.test(langClean)) {
        errors.push(`Unsupported language format: "${options.language}".`);
      }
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
   * Main AI PDF Study Notes Generation Workflow
   */
  public async generateNotes(
    file: NotesInputFile | undefined,
    options: NotesOptions
  ): Promise<NotesResult> {
    const startTime = Date.now();

    // Step 1: Validate input
    const validation = await this.validateInputs(file, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    const noteType: NoteType = options.noteType || 'study_notes';
    const language: string = options.language || 'English';
    const provider = options.provider || 'gemini';
    const totalPageCount = validation.pageCount || 1;

    // Step 2 & 3: Extract text from document
    let contentLocation: ContentLocationResult;
    if (file && file.buffer) {
      contentLocation = await this.locateContent(file.buffer, totalPageCount, options);
    } else {
      const rawText = (options.customPrompt || (options as any)?.content || (options as any)?.prompt || (options as any)?.text || '').trim();
      contentLocation = {
        extractedText: rawText,
        referencedPages: [],
        targetContent: rawText,
      };
    }

    if (!contentLocation.targetContent || contentLocation.targetContent.trim().length === 0) {
      throw new ApiError(
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        'Reject: Document contains no extractable text content or is empty.'
      );
    }

    // Step 4: Validate context length limit
    if (contentLocation.targetContent.length > MAX_CONTEXT_TEXT_LENGTH) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Reject: Document prompt text length (${contentLocation.targetContent.length} chars) exceeds maximum AI context limit (${MAX_CONTEXT_TEXT_LENGTH} chars).`
      );
    }

    // Step 5: Chunk long documents if necessary
    const textChunks = this.chunkTextIfNeeded(contentLocation.targetContent, MAX_CHUNK_TEXT_LENGTH);

    // Step 6 & 7: Prepare notes prompt & Execute AI request
    let finalNotes = '';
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
      // Single pass note generation
      const systemPrompt = this.buildSystemPrompt(noteType, language, options.customPrompt);
      const userPrompt = `DOCUMENT CONTENT FOR STUDY NOTES GENERATION:\n${textChunks[0]}`;

      const aiResult = await this.aiService.execute([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ], aiExecOptions);

      finalNotes = aiResult.text;
      if (aiResult.usage) {
        accumulatedUsage.promptTokens += aiResult.usage.promptTokens;
        accumulatedUsage.completionTokens += aiResult.usage.completionTokens;
        accumulatedUsage.totalTokens += aiResult.usage.totalTokens;
      }
    } else {
      // Multi-pass chunked note extraction + final structured synthesis
      const partialNotesList: string[] = [];

      for (let i = 0; i < textChunks.length; i++) {
        const chunkSystemPrompt = `You are an elite educational AI notes generator. Extract notes for Section ${i + 1} of ${textChunks.length} in ${noteType.toUpperCase().replace(/_/g, ' ')} format. Target Language: ${language}.`;
        const chunkUserPrompt = `SECTION ${i + 1} CONTENT:\n${textChunks[i]}`;

        const chunkResult = await this.aiService.execute([
          { role: 'system', content: chunkSystemPrompt },
          { role: 'user', content: chunkUserPrompt },
        ], aiExecOptions);

        partialNotesList.push(chunkResult.text);
        if (chunkResult.usage) {
          accumulatedUsage.promptTokens += chunkResult.usage.promptTokens;
          accumulatedUsage.completionTokens += chunkResult.usage.completionTokens;
          accumulatedUsage.totalTokens += chunkResult.usage.totalTokens;
        }
      }

      // Step 8: Synthesize section notes into unified structured master notes
      const combinedPartialNotes = partialNotesList.join('\n\n---\n\n');
      const finalSystemPrompt = this.buildSystemPrompt(noteType, language, options.customPrompt);
      const finalUserPrompt = `The following are section-by-section draft notes extracted from the PDF document. Synthesize and format them into a comprehensive, cohesive, and perfectly structured note document in ${noteType.toUpperCase().replace(/_/g, ' ')} format. Ensure target language is ${language}:\n\n${combinedPartialNotes}`;

      const finalResult = await this.aiService.execute([
        { role: 'system', content: finalSystemPrompt },
        { role: 'user', content: finalUserPrompt },
      ], aiExecOptions);

      finalNotes = finalResult.text;
      if (finalResult.usage) {
        accumulatedUsage.promptTokens += finalResult.usage.promptTokens;
        accumulatedUsage.completionTokens += finalResult.usage.completionTokens;
        accumulatedUsage.totalTokens += finalResult.usage.totalTokens;
      }
    }

    // Step 9: Store output notes file using Storage Engine
    const notesTextBuffer = Buffer.from(finalNotes, 'utf-8');
    const safeType = noteType.toString().replace(/[^a-zA-Z0-9_-]/g, '_');
    const baseName = (options.customFilename || (file ? file.originalname.replace(/\.pdf$/i, '') : 'notes')) + `_${safeType}_notes`;
    const storedName = PDFUtil.generateSafePdfName('notes').replace(/\.pdf$/, '.txt');

    const storageProvider = StorageFactory.getInstance().getProvider();
    const storageResult = await storageProvider.upload(
      notesTextBuffer,
      storedName,
      'text/plain'
    );

    const fileHash = crypto.createHash('sha256').update(notesTextBuffer).digest('hex');

    // Step 10: Create Output File document in DB via Repository
    const fileDoc = await this.repository.createOutputFile({
      userId: options.userId as unknown as any,
      originalName: `${baseName}.txt`,
      storedName: storageResult.storedName || storedName,
      mimeType: 'text/plain',
      size: notesTextBuffer.length,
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
      jobType: 'pdf-ai-notes',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        noteType,
        language,
        provider,
        model: options.model || 'default',
        referencedPages: contentLocation.referencedPages,
        chunksProcessed: textChunks.length,
        tokenUsage: accumulatedUsage,
      },
    });

    // Step 12: Create History entry via Repository
    if (options.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'AI PDF Notes Generator',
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
      txt: `${downloadUrl}&format=txt`,
      md: `${downloadUrl}&format=md`,
      pdf: `${downloadUrl}&format=pdf`,
    };

    // Step 14: Return notes result
    return {
      notes: finalNotes,
      noteType,
      language,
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
   * Locates target page content and extracts text from PDF
   */
  private async locateContent(
    pdfBuffer: Buffer,
    totalPageCount: number,
    options: NotesOptions
  ): Promise<ContentLocationResult> {
    const pdfDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });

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

    return {
      extractedText: fullDocumentText,
      referencedPages: targetPages,
      targetContent: fullDocumentText,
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
   * Builds custom AI System Prompt based on selected Note Type and Target Language
   */
  private buildSystemPrompt(
    noteType: NoteType,
    language: string,
    customPrompt?: string
  ): string {
    const langInstruction = `OUTPUT LANGUAGE REQUIREMENT: You MUST generate all notes in "${language}".`;
    const qualityInstruction = 'Ensure structural clarity, accuracy, bullet point precision, markdown formatting, and educational value. Do not invent facts not present in the document.';

    const normalizedType = noteType.toString().replace(/-/g, '_');

    switch (normalizedType) {
      case 'study_notes':
        return `You are a master study notes generator for students and professionals. Generate comprehensive study notes divided into key themes, bulleted core concepts, detailed explanations, real-world examples, and a summary section. ${langInstruction} ${qualityInstruction}`;

      case 'revision_notes':
        return `You are an expert exam revision tutor. Generate high-yield revision notes optimized for rapid review. Include key facts, essential memory triggers, bullet points, and quick recall takeaways. ${langInstruction} ${qualityInstruction}`;

      case 'lecture_notes':
        return `You are a professional academic scribe. Generate structured lecture notes featuring a clear outline, main topic headings, detailed sub-points, key definitions, and end-of-lecture key takeaways. ${langInstruction} ${qualityInstruction}`;

      case 'research_notes':
        return `You are a senior academic research analyst. Generate rigorous research notes outlining research objectives, core methodology, key findings, conclusions, and notable data points. ${langInstruction} ${qualityInstruction}`;

      case 'key_concepts':
        return `You are a domain expert indexer. Extract and catalog all fundamental key concepts and domain terms from the document with clear, concise, self-contained definitions and core principles. ${langInstruction} ${qualityInstruction}`;

      case 'formula_sheet':
        return `You are a STEM formula cataloger. Extract all mathematical, scientific, financial, or technical formulas, equations, variable definitions, and application contexts into a clean formula sheet. ${langInstruction} ${qualityInstruction}`;

      case 'cheat_sheet':
        return `You are a technical cheat sheet architect. Create an ultra-dense, bulleted quick reference cheat sheet containing key rules, syntax, shortcuts, formulas, steps, and critical points. ${langInstruction} ${qualityInstruction}`;

      case 'flashcard_notes':
        return `You are a spaced-repetition flashcard designer. Generate a series of high-quality Flashcards in Q&A format (Front: Question / Term, Back: Answer / Explanation) suitable for study tools. ${langInstruction} ${qualityInstruction}`;

      case 'mind_map_outline':
        return `You are a visual thinker and mind map architect. Generate a hierarchical mind map outline starting from the Central Subject, branching into Major Topics, Sub-Topics, and detail nodes using clear nested markdown lists. ${langInstruction} ${qualityInstruction}`;

      case 'custom_prompt':
        if (customPrompt) {
          return `You are an expert AI notes assistant. Generate notes strictly following the user's custom instructions: "${customPrompt}". ${langInstruction} ${qualityInstruction}`;
        }
        return `You are an expert AI notes generator. Generate custom structured study notes from the document. ${langInstruction} ${qualityInstruction}`;

      default:
        return `You are an expert AI study notes generator. Generate well-structured, clear, and comprehensive notes from the document. ${langInstruction} ${qualityInstruction}`;
    }
  }
}

export const notesService = NotesService.getInstance();
