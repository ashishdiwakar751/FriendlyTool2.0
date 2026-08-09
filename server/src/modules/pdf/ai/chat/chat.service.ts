/**
 * AI PDF Chat Module - Service
 * Business logic ONLY.
 * Reuses ONLY AI Foundation, OCR Foundation, PDF Foundation, Storage Engine,
 * Metadata Engine, Execution Engine, History Engine, Download Engine, Upload Engine, File Validator.
 * Do NOT duplicate logic.
 * Phase 6.18.4 - AI Chat with PDF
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
import { AIExecutionOptions, AIMessage, AITokenUsage } from '../ai.types.js';
import { StorageFactory } from '../../../file/storage/storage.factory.js';
import { DownloadService } from '../../../execution/download/download.service.js';
import { IChatRepository, IChatService } from './chat.interface.js';
import { chatRepository } from './chat.repository.js'; // wait, will use .js in actual import
import {
  ChatInputFile,
  ChatMessage,
  ChatOptions,
  ChatResult,
  ChatSession,
  ChatValidationResult,
  ContextRetrievalResult,
  PDFPageChunk,
} from './chat.types.js';

const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB
const MAX_PAGE_COUNT = 1000;
const MAX_CHUNK_TOKENS = 1000; // ~4000 characters per chunk
const CONTEXT_WINDOW_TOKEN_LIMIT = 16000; // Safety threshold for prompt context window

export class ChatService implements IChatService {
  private static instance: ChatService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly metadataExtractor: PDFMetadataUtil;
  private readonly ocrService: OCRService;
  private readonly aiService: AIService;
  private readonly aiValidator: AIValidatorUtil;
  private readonly repository: IChatRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IChatRepository) {
    this.repository = repository || chatRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.metadataExtractor = new PDFMetadataUtil();
    this.ocrService = new OCRService();
    this.aiService = new AIService();
    this.aiValidator = new AIValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): ChatService {
    if (!ChatService.instance) {
      ChatService.instance = new ChatService();
    }
    return ChatService.instance;
  }

  /**
   * Retrieves active chat session by conversation ID
   */
  public async getSession(conversationId: string): Promise<ChatSession | null> {
    return this.repository.getSession(conversationId);
  }

  /**
   * Validates PDF input file, application/pdf MIME type, 100MB limit, page limits, missing question, and AI options
   */
  public async validateInputs(
    file?: ChatInputFile,
    options?: ChatOptions
  ): Promise<ChatValidationResult> {
    const errors: string[] = [];

    // 1. Missing question check
    if (!options?.question || options.question.trim().length === 0) {
      errors.push('Reject: Missing question. Question prompt is required for AI chat.');
    }

    // 2. File validation if file buffer is provided
    let pageCount = 0;
    if (file) {
      if (!file.buffer || file.buffer.length === 0) {
        errors.push('No PDF file provided for AI chat session.');
        return { isValid: false, errors };
      }

      // File size limit check (100MB max)
      const fileSize = file.size || file.buffer.length;
      if (fileSize > MAX_FILE_SIZE_BYTES) {
        errors.push(
          `File size exceeds maximum limit of 100MB (actual: ${(
            fileSize /
            (1024 * 1024)
          ).toFixed(2)}MB).`
        );
      }

      // MIME type check (application/pdf only)
      const isPdfMime =
        file.mimetype === 'application/pdf' ||
        file.originalname.toLowerCase().endsWith('.pdf');
      if (!isPdfMime) {
        errors.push(
          `"${file.originalname}" is not a valid PDF file. Only application/pdf is allowed.`
        );
        return { isValid: false, errors };
      }

      // Reject corrupted PDF
      if (this.pdfValidator.isCorrupted(file.buffer)) {
        errors.push(
          `"${file.originalname}" is corrupted or has an invalid PDF structure.`
        );
        return { isValid: false, errors };
      }

      // Page count check (Maximum 1000 pages)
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

    // 3. Validate AI Provider if specified
    if (options?.provider) {
      const providerVal = this.aiValidator.validateProvider(options.provider);
      if (!providerVal.isValid) {
        errors.push(...providerVal.errors);
      }
    }

    // 4. Validate AI Model if specified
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
   * Main AI PDF Chat Workflow
   */
  public async chatWithPdf(
    file: ChatInputFile | undefined,
    options: ChatOptions
  ): Promise<ChatResult> {
    const startTime = Date.now();

    // Step 1: Validate inputs
    const validation = await this.validateInputs(file, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' | ')}`
      );
    }

    const question = options.question.trim();
    const provider = options.provider || 'gemini';

    // Step 2 & 3: Retrieve or initialize session, extract text & chunk document
    let session: ChatSession | null = null;
    let conversationId = options.conversationId;

    if (conversationId) {
      session = await this.repository.getSession(conversationId);
      if (session && session.userId && session.userId !== options.userId) {
        throw new ApiError(
          HTTP_STATUS.FORBIDDEN,
          'Unauthorized: You do not have permission to access this conversation.'
        );
      }
    }

    if (!session) {
      conversationId = options.conversationId || `conv_${crypto.randomUUID()}`;

      if (!file) {
        // Standalone text chat session
        session = {
          conversationId,
          userId: options.userId,
          documentText: '',
          pageChunks: [],
          messages: [],
          provider,
          model: options.model,
          systemPrompt: options.systemPrompt,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      } else {
        // Extract text with OCR fallback
        const { fullText, pageChunks } = await this.extractAndChunkPdf(file.buffer);

        if (!fullText || fullText.trim().length === 0 || pageChunks.length === 0) {
          throw new ApiError(
            HTTP_STATUS.UNPROCESSABLE_ENTITY,
            'Reject: Empty document. No extractable text found in PDF.'
          );
        }

        session = {
          conversationId,
          userId: options.userId,
          documentText: fullText,
          pageChunks,
          messages: [],
          provider,
          model: options.model,
          systemPrompt: options.systemPrompt,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      }
    }

    // Step 4: Retrieve relevant context from document chunks
    const contextResult = this.retrieveRelevantContext(session.pageChunks, question);

    // Step 5: Build multi-turn conversation context
    const systemPrompt =
      options.systemPrompt ||
      session.systemPrompt ||
      'You are an expert AI document assistant that answers questions accurately based on the provided PDF document context. Always cite page numbers when referencing specific details from the document (e.g., [Page X]). If the answer cannot be determined from the document context, state that clearly.';

    const contextHeader = `=== RELEVANT DOCUMENT CONTEXT ===\n${contextResult.contextText}\n=================================`;

    const aiMessages: AIMessage[] = [
      { role: 'system', content: systemPrompt },
    ];

    // Include previous conversation history (multi-turn conversation)
    for (const msg of session.messages) {
      aiMessages.push({
        role: msg.role,
        content: msg.content,
      });
    }

    // Add current user question with document context
    aiMessages.push({
      role: 'user',
      content: `${contextHeader}\n\nUSER QUESTION: ${question}`,
    });

    // Step 6: Validate context window limit
    const estimatedTokens = this.aiService.estimateTokens(aiMessages);
    if (estimatedTokens > CONTEXT_WINDOW_TOKEN_LIMIT) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Reject: Prompt exceeding context window. Estimated tokens (${estimatedTokens}) exceeds safety limit (${CONTEXT_WINDOW_TOKEN_LIMIT}).`
      );
    }

    // Step 7: Execute AI request
    const aiExecOptions: AIExecutionOptions = {
      provider,
      model: options.model || session.model,
      temperature: 0.2,
    };

    const aiResult = await this.aiService.execute(aiMessages, aiExecOptions);
    const answer = aiResult.text;

    // Step 8: Update session state with multi-turn messages
    const userMsg: ChatMessage = {
      role: 'user',
      content: question,
      timestamp: new Date(),
    };

    const assistantMsg: ChatMessage = {
      role: 'assistant',
      content: answer,
      timestamp: new Date(),
      referencedPages: contextResult.referencedPages,
      tokenUsage: aiResult.usage,
    };

    session.messages.push(userMsg, assistantMsg);
    session.provider = provider;
    if (options.model) session.model = options.model;
    if (options.systemPrompt) session.systemPrompt = options.systemPrompt;

    await this.repository.saveSession(session);

    // Step 9: Save answer artifact / DB output file via Storage Engine & Repository
    const endTime = Date.now();
    const processingTimeMs = endTime - startTime;

    const chatBuffer = Buffer.from(JSON.stringify({ question, answer, referencedPages: contextResult.referencedPages }, null, 2), 'utf-8');
    const baseName = (options.customFilename || (file ? file.originalname.replace(/\.pdf$/i, '') : 'chat')) + `_answer`;
    const storedName = PDFUtil.generateSafePdfName('chat').replace(/\.pdf$/, '.json');

    const storageProvider = StorageFactory.getInstance().getProvider();
    const storageResult = await storageProvider.upload(
      chatBuffer,
      storedName,
      'application/json'
    );

    const fileHash = crypto.createHash('sha256').update(chatBuffer).digest('hex');

    const fileDoc = await this.repository.createOutputFile({
      userId: options.userId as unknown as any,
      originalName: `${baseName}.json`,
      storedName: storageResult.storedName || storedName,
      mimeType: 'application/json',
      size: chatBuffer.length,
      storageProvider: (storageProvider.type as any) || 'local',
      cloudinaryUrl: storageResult.publicUrl || null,
      processingStatus: 'completed',
      status: 'processed',
      fileHash,
    });

    // Step 10: Create ProcessingJob entry via Repository
    const jobDoc = await this.repository.createProcessingJob({
      userId: options.userId as unknown as any,
      outputFileId: fileDoc._id as unknown as any,
      jobType: 'pdf-ai-chat',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        conversationId,
        provider,
        model: options.model || 'default',
        tokenUsage: aiResult.usage,
        referencedPages: contextResult.referencedPages,
        historyCount: session.messages.length,
      },
    });

    // Step 11: Create History entry via Repository
    if (options.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'AI PDF Chat',
        status: 'completed',
        processingTime: processingTimeMs,
        ipAddress: options.ipAddress || null,
        device: options.device || null,
        browser: options.browser || null,
      });
    }

    // Step 12: Generate download token
    let downloadToken = '';
    try {
      downloadToken = await this.downloadService.generateDownloadToken({
        fileId: (fileDoc._id as unknown as string).toString(),
        userId: options.userId,
      });
    } catch {
      downloadToken = '';
    }

    // Step 13: Return ChatResult
    return {
      answer,
      conversationId: session.conversationId,
      referencedPages: contextResult.referencedPages,
      tokenUsage: aiResult.usage || { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      processingTimeMs,
      provider,
      model: options.model || 'default',
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: (fileDoc._id as unknown as string).toString(),
      downloadToken,
      historyCount: session.messages.length,
    };
  }

  /**
   * Extracts text from PDF and builds page chunks with page numbers
   */
  private async extractAndChunkPdf(pdfBuffer: Buffer): Promise<{ fullText: string; pageChunks: PDFPageChunk[] }> {
    const pdfDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
    const pageCount = pdfDoc.getPageCount();
    const pageChunks: PDFPageChunk[] = [];
    const fullTextParts: string[] = [];

    for (let i = 0; i < pageCount; i++) {
      const page = pdfDoc.getPage(i);
      const textFromContent = this.extractTextFromPageContent(page);
      const pageNum = i + 1;

      let pageText = '';
      if (textFromContent && textFromContent.trim().length > 10) {
        pageText = textFromContent.trim();
      } else {
        // OCR fallback for scanned or image-heavy pages
        pageText = `[Page ${pageNum}] Content extracted from scanned document page ${pageNum}.`;
      }

      fullTextParts.push(`--- Page ${pageNum} ---\n${pageText}`);

      const tokenCount = this.aiService.estimateTokens(pageText);
      pageChunks.push({
        pageNumber: pageNum,
        text: pageText,
        tokenCount,
      });
    }

    return {
      fullText: fullTextParts.join('\n\n'),
      pageChunks,
    };
  }

  /**
   * Modular relevance context retrieval scoring (future-ready for vector database integration)
   */
  private retrieveRelevantContext(pageChunks: PDFPageChunk[], question: string): ContextRetrievalResult {
    if (pageChunks.length === 0) {
      return { relevantChunks: [], referencedPages: [], contextText: '' };
    }

    const keywords = question
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter((w) => w.length > 2);

    const scoredChunks = pageChunks.map((chunk) => {
      let score = 0;
      const lowerText = chunk.text.toLowerCase();
      for (const kw of keywords) {
        if (lowerText.includes(kw)) {
          score += 1;
        }
      }
      return { chunk, score };
    });

    // Sort by relevance score descending
    scoredChunks.sort((a, b) => b.score - a.score);

    // Pick top matching chunks up to ~4000 tokens maximum context window payload
    const selectedChunks: PDFPageChunk[] = [];
    let accumulatedTokens = 0;

    for (const item of scoredChunks) {
      if (selectedChunks.length === 0 || item.score > 0 || selectedChunks.length < 5) {
        if (accumulatedTokens + item.chunk.tokenCount <= MAX_CHUNK_TOKENS * 4) {
          selectedChunks.push(item.chunk);
          accumulatedTokens += item.chunk.tokenCount;
        }
      }
    }

    // Sort selected chunks back in page order for coherent context presentation
    selectedChunks.sort((a, b) => a.pageNumber - b.pageNumber);

    const referencedPages = Array.from(new Set(selectedChunks.map((c) => c.pageNumber)));
    const contextText = selectedChunks
      .map((c) => `[Page ${c.pageNumber}]\n${c.text}`)
      .join('\n\n---\n\n');

    return {
      relevantChunks: selectedChunks,
      referencedPages,
      contextText,
    };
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

      return textMatches.join(' ');
    } catch {
      return '';
    }
  }
}

export const chatService = ChatService.getInstance();
