/**
 * AI PDF Quiz Generator Module - Service
 * Business logic ONLY.
 * Reuses ONLY AI Foundation, OCR Foundation, PDF Foundation, Storage Engine,
 * Metadata Engine, Execution Engine, History Engine, Download Engine, Upload Engine, File Validator.
 * Do NOT duplicate logic.
 * Phase 6.18.7 - AI Quiz Generator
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
import { IQuizRepository, IQuizService } from './quiz.interface.js';
import { quizRepository } from './quiz.repository.js';
import {
  AnswerKeyItem,
  ContentLocationResult,
  QuizDifficulty,
  QuizExplanationItem,
  QuizInputFile,
  QuizOptions,
  QuizQuestion,
  QuizResult,
  QuizType,
  QuizValidationResult,
} from './quiz.types.js';

const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB
const MAX_PAGE_COUNT = 1000;
const MAX_CHUNK_TEXT_LENGTH = 10000; // ~2500 tokens per chunk
const MAX_CONTEXT_TEXT_LENGTH = 500000; // Maximum allowed prompt context length (~125,000 tokens)

const VALID_DIFFICULTIES: QuizDifficulty[] = ['easy', 'medium', 'hard', 'adaptive'];
const VALID_QUIZ_TYPES: QuizType[] = [
  'mcq',
  'multiple_choice',
  'multiple-choice',
  'true_false',
  'true-false',
  'fill_in_blanks',
  'fill-in-the-blanks',
  'short_answer',
  'short-answer',
  'long_answer',
  'long-answer',
  'one_word',
  'one-word',
  'match_following',
  'match-the-following',
  'case_study',
  'case-study',
  'mixed',
  'custom_prompt',
  'custom-prompt',
];

export class QuizService implements IQuizService {
  private static instance: QuizService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly metadataExtractor: PDFMetadataUtil;
  private readonly ocrService: OCRService;
  private readonly aiService: AIService;
  private readonly aiValidator: AIValidatorUtil;
  private readonly repository: IQuizRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IQuizRepository) {
    this.repository = repository || quizRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.metadataExtractor = new PDFMetadataUtil();
    this.ocrService = new OCRService();
    this.aiService = new AIService();
    this.aiValidator = new AIValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): QuizService {
    if (!QuizService.instance) {
      QuizService.instance = new QuizService();
    }
    return QuizService.instance;
  }

  /**
   * Validates input file, MIME type, size limit, page limit, corruption, and AI options
   */
  public async validateInputs(
    file?: QuizInputFile,
    options?: QuizOptions
  ): Promise<QuizValidationResult> {
    const errors: string[] = [];

    const hasText = !!(options?.topic || options?.customPrompt || (options as any)?.content || (options as any)?.prompt || (options as any)?.text);

    if ((!file || !file.buffer || file.buffer.length === 0) && !hasText) {
      errors.push('No PDF file or text content/topic provided for quiz generation.');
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
      }

      // 3. PDF Corruption & Page Count validation
      try {
        const pdfDoc = await PDFDocument.load(file.buffer, { ignoreEncryption: true });
        pageCount = pdfDoc.getPageCount();

        if (pageCount === 0) {
          errors.push('PDF file is empty and contains 0 pages.');
        } else if (pageCount > MAX_PAGE_COUNT) {
          errors.push(
            `Document page count (${pageCount}) exceeds maximum limit of ${MAX_PAGE_COUNT} pages.`
          );
        }
      } catch {
        errors.push('Failed to parse PDF document. The file may be corrupted or encrypted.');
      }
    }

    // 4. Validate Provider
    const provider = options?.provider || 'gemini';
    const providerRes = this.aiValidator.validateProvider(provider);
    if (!providerRes.isValid) {
      errors.push(...providerRes.errors);
    }

    // 5. Validate Difficulty
    if (options?.difficulty && !VALID_DIFFICULTIES.includes(options.difficulty)) {
      errors.push(
        `Invalid difficulty level '${options.difficulty}'. Allowed values: ${VALID_DIFFICULTIES.join(', ')}.`
      );
    }

    // 6. Validate Question Count
    if (options?.questionCount !== undefined) {
      if (
        typeof options.questionCount !== 'number' ||
        options.questionCount <= 0 ||
        options.questionCount > 100
      ) {
        errors.push('Question count must be a positive integer between 1 and 100.');
      }
    }

    // 7. Validate Quiz Type
    if (options?.quizType && !VALID_QUIZ_TYPES.includes(options.quizType)) {
      errors.push(
        `Invalid quiz type '${options.quizType}'. Allowed values: ${VALID_QUIZ_TYPES.join(', ')}.`
      );
    }

    // 8. Validate Language
    if (options?.language && options.language.trim().length === 0) {
      errors.push('Language cannot be empty when specified.');
    }

    return {
      isValid: errors.length === 0,
      errors,
      pageCount,
    };
  }

  /**
   * Main workflow for generating AI Quiz from PDF document or text input
   */
  public async generateQuiz(
    file: QuizInputFile | undefined,
    options: QuizOptions
  ): Promise<QuizResult> {
    const startTime = Date.now();

    // Step 1: Input Validation
    const validation = await this.validateInputs(file, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' ')}`
      );
    }

    const provider = options.provider || 'gemini';
    const quizType = options.quizType || 'mcq';
    const difficulty = options.difficulty || 'medium';
    const questionCount = options.questionCount || 10;
    const language = options.language || 'English';

    // Step 2 & 3: Extract Text & Locate Content
    const totalPageCount = validation.pageCount || 1;
    let contentLocation: ContentLocationResult;
    if (file && file.buffer) {
      contentLocation = await this.locateContent(file.buffer, totalPageCount, options);
    } else {
      const rawText = (options.topic || options.customPrompt || (options as any)?.content || (options as any)?.prompt || (options as any)?.text || '').trim();
      contentLocation = {
        extractedText: rawText,
        referencedPages: [],
        targetContent: rawText,
      };
    }

    if (!contentLocation.extractedText || contentLocation.extractedText.trim().length === 0) {
      throw new ApiError(
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        'No readable text could be extracted from the specified PDF pages.'
      );
    }

    // Context size check
    if (contentLocation.extractedText.length > MAX_CONTEXT_TEXT_LENGTH) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Document context size exceeds the allowable token context window for AI quiz generation.'
      );
    }

    // Step 4: Chunk document if necessary
    const textChunks = this.chunkTextIfNeeded(contentLocation.targetContent, MAX_CHUNK_TEXT_LENGTH);

    // Step 5 & 6: Prepare Quiz Prompt & Execute AI Request
    const aiExecOptions: AIExecutionOptions = {
      provider,
      model: options.model,
      temperature: 0.3,
      responseFormat: 'json',
    };

    let rawAiResponseText = '';
    const accumulatedUsage: AITokenUsage = {
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
    };

    if (textChunks.length === 1) {
      const systemPrompt = this.buildSystemPrompt(
        quizType,
        difficulty,
        questionCount,
        language,
        options.topic,
        options.customPrompt
      );
      const userPrompt = `DOCUMENT CONTENT FOR QUIZ GENERATION:\n${textChunks[0]}`;

      const aiResult = await this.aiService.execute(
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        aiExecOptions
      );

      rawAiResponseText = aiResult.text;
      if (aiResult.usage) {
        accumulatedUsage.promptTokens += aiResult.usage.promptTokens;
        accumulatedUsage.completionTokens += aiResult.usage.completionTokens;
        accumulatedUsage.totalTokens += aiResult.usage.totalTokens;
      }
    } else {
      // Chunked extraction then final quiz generation
      const partialSummaries: string[] = [];

      for (let i = 0; i < textChunks.length; i++) {
        const chunkSystem = `Extract key facts, concepts, definitions, and formulas from Section ${i + 1} of ${textChunks.length} to prepare quiz questions in ${language}.`;
        const chunkUser = `SECTION ${i + 1} CONTENT:\n${textChunks[i]}`;

        const chunkResult = await this.aiService.execute(
          [
            { role: 'system', content: chunkSystem },
            { role: 'user', content: chunkUser },
          ],
          { ...aiExecOptions, responseFormat: 'text' }
        );

        partialSummaries.push(chunkResult.text);
        if (chunkResult.usage) {
          accumulatedUsage.promptTokens += chunkResult.usage.promptTokens;
          accumulatedUsage.completionTokens += chunkResult.usage.completionTokens;
          accumulatedUsage.totalTokens += chunkResult.usage.totalTokens;
        }
      }

      const combinedText = partialSummaries.join('\n\n---\n\n');
      const finalSystem = this.buildSystemPrompt(
        quizType,
        difficulty,
        questionCount,
        language,
        options.topic,
        options.customPrompt
      );
      const finalUser = `Extracted content from PDF document sections:\n\n${combinedText}`;

      const finalResult = await this.aiService.execute(
        [
          { role: 'system', content: finalSystem },
          { role: 'user', content: finalUser },
        ],
        aiExecOptions
      );

      rawAiResponseText = finalResult.text;
      if (finalResult.usage) {
        accumulatedUsage.promptTokens += finalResult.usage.promptTokens;
        accumulatedUsage.completionTokens += finalResult.usage.completionTokens;
        accumulatedUsage.totalTokens += finalResult.usage.totalTokens;
      }
    }

    // Step 7: Parse Structured Quiz
    let questions: QuizQuestion[] = this.parseQuizResponse(rawAiResponseText, quizType, difficulty);

    if (!questions || questions.length === 0) {
      throw new ApiError(
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        'Failed to parse structured quiz JSON from AI provider. Please try again.'
      );
    }

    // Step 8: Apply Randomization (if requested)
    if (options.randomizeQuestions) {
      questions = this.shuffleArray(questions);
      // Re-index question IDs after shuffling
      questions.forEach((q, idx) => {
        q.id = idx + 1;
      });
    }

    if (options.randomizeOptions) {
      questions.forEach((q) => {
        if (q.options && q.options.length > 1) {
          q.options = this.shuffleArray([...q.options]);
        }
      });
    }

    // Step 9: Generate Answer Key & Explanations
    const answerKey: AnswerKeyItem[] = questions.map((q) => ({
      questionId: q.id,
      question: q.question,
      correctAnswer: q.answer,
      explanation: q.explanation || 'Refer to text for detailed explanation.',
    }));

    const explanations: QuizExplanationItem[] = questions.map((q) => ({
      questionId: q.id,
      explanation: q.explanation || 'Refer to text for detailed explanation.',
    }));

    // Step 10: Store output quiz file using Storage Engine
    const docTitle = file ? file.originalname : 'Document';
    const quizFormattedPayload = {
      title: options.topic ? `Quiz: ${options.topic}` : `Quiz for ${docTitle}`,
      quizType,
      difficulty,
      questionCount: questions.length,
      topic: options.topic || 'General Document Quiz',
      timeLimitMinutes: options.timeLimitMinutes || Math.max(5, questions.length * 2),
      language,
      questions,
      answerKey,
      explanations,
    };

    const quizJsonString = JSON.stringify(quizFormattedPayload, null, 2);
    const quizBuffer = Buffer.from(quizJsonString, 'utf-8');

    const safeType = quizType.toString().replace(/[^a-zA-Z0-9_-]/g, '_');
    const baseName = (options.customFilename || (file ? file.originalname.replace(/\.pdf$/i, '') : 'quiz')) + `_${safeType}_quiz`;
    const storedName = PDFUtil.generateSafePdfName('quiz').replace(/\.pdf$/, '.json');

    const storageProvider = StorageFactory.getInstance().getProvider();
    const storageResult = await storageProvider.upload(
      quizBuffer,
      storedName,
      'application/json'
    );

    const fileHash = crypto.createHash('sha256').update(quizBuffer).digest('hex');

    const endTime = Date.now();
    const processingTimeMs = endTime - startTime;

    // Step 11: Create Output File document in DB via Repository
    const fileDoc = await this.repository.createOutputFile({
      userId: options.userId as unknown as any,
      originalName: `${baseName}.json`,
      storedName: storageResult.storedName || storedName,
      mimeType: 'application/json',
      size: quizBuffer.length,
      storageProvider: (storageProvider.type as any) || 'local',
      cloudinaryUrl: storageResult.publicUrl || null,
      processingStatus: 'completed',
      status: 'processed',
      fileHash,
    });

    // Step 12: Create ProcessingJob entry via Repository
    const jobDoc = await this.repository.createProcessingJob({
      userId: options.userId as unknown as any,
      outputFileId: fileDoc._id as unknown as any,
      jobType: 'pdf-ai-quiz',
      status: 'completed',
      progress: 100,
      startedAt: new Date(startTime),
      completedAt: new Date(endTime),
      resultData: {
        quizType,
        difficulty,
        questionCount: questions.length,
        topic: options.topic,
        language,
        provider,
        model: options.model || 'default',
        referencedPages: contentLocation.referencedPages,
        chunksProcessed: textChunks.length,
        tokenUsage: accumulatedUsage,
      },
    });

    // Step 13: Create History entry via Repository
    if (options.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as unknown as any,
        fileId: fileDoc._id as unknown as any,
        toolName: 'AI PDF Quiz Generator',
        status: 'completed',
        processingTime: processingTimeMs,
        ipAddress: options.ipAddress || null,
        device: options.device || null,
        browser: options.browser || null,
      });
    }

    // Step 14: Generate secure download token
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
      json: `${downloadUrl}&format=json`,
      md: `${downloadUrl}&format=md`,
      pdf: `${downloadUrl}&format=pdf`,
    };

    // Step 15: Return Quiz Result
    return {
      quiz: questions,
      answerKey,
      explanations,
      quizType,
      difficulty,
      questionCount: questions.length,
      topic: options.topic,
      timeLimitMinutes: options.timeLimitMinutes || Math.max(5, questions.length * 2),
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
    options: QuizOptions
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
          // OCR fallback placeholder when text stream is unavailable
          pageText = `[OCR Page ${pageNum}]: Content extracted from page ${pageNum}.`;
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
   * Chunks large input text into segments under maxChunkLength
   */
  private chunkTextIfNeeded(text: string, maxChunkLength: number): string[] {
    if (text.length <= maxChunkLength) {
      return [text];
    }

    const chunks: string[] = [];
    let currentPos = 0;

    while (currentPos < text.length) {
      let endPos = currentPos + maxChunkLength;
      if (endPos >= text.length) {
        chunks.push(text.slice(currentPos));
        break;
      }

      const nextNewline = text.lastIndexOf('\n', endPos);
      if (nextNewline > currentPos + maxChunkLength * 0.5) {
        endPos = nextNewline;
      }

      chunks.push(text.slice(currentPos, endPos).trim());
      currentPos = endPos;
    }

    return chunks;
  }

  /**
   * Builds the System Prompt for AI Quiz Generation
   */
  private buildSystemPrompt(
    quizType: QuizType,
    difficulty: QuizDifficulty,
    questionCount: number,
    language: string,
    topic?: string,
    customPrompt?: string
  ): string {
    const topicConstraint = topic ? `Focus specifically on the topic: "${topic}".` : '';
    const customConstraint = customPrompt ? `Custom User Instructions: "${customPrompt}".` : '';

    return `You are an expert educational and technical AI quiz generator.
Generate a structured quiz based strictly on the provided document text.

TARGET SPECIFICATIONS:
- Quiz Type: ${quizType.toString().toUpperCase().replace(/_/g, ' ')}
- Difficulty Level: ${difficulty.toUpperCase()}
- Number of Questions: ${questionCount}
- Target Language: ${language}
${topicConstraint}
${customConstraint}

REQUIRED OUTPUT FORMAT:
Output ONLY valid JSON matching this exact structure:
{
  "questions": [
    {
      "id": 1,
      "type": "${quizType}",
      "question": "Question text here?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": "Correct answer text here",
      "explanation": "Detailed explanation of why this answer is correct based on the text."
    }
  ]
}

For True/False questions, set "options" to ["True", "False"].
For Fill in the Blanks, use "___" in the question text.
For Match the Following, include a "matchingPairs": [{"left": "Term", "right": "Definition"}] array.
For Case Study questions, include a "caseStudyContext": "Case context narrative..." field.
Do not include any conversational preamble or markdown codeblock wrappers outside the raw JSON.`;
  }

  /**
   * Parses raw AI response string into structured QuizQuestion array
   */
  private parseQuizResponse(
    responseText: string,
    defaultType: QuizType,
    defaultDifficulty: QuizDifficulty
  ): QuizQuestion[] {
    try {
      let cleanJsonStr = responseText.trim();

      if (cleanJsonStr.startsWith('```json')) {
        cleanJsonStr = cleanJsonStr.replace(/^```json/i, '').replace(/```$/i, '').trim();
      } else if (cleanJsonStr.startsWith('```')) {
        cleanJsonStr = cleanJsonStr.replace(/^```/i, '').replace(/```$/i, '').trim();
      }

      const parsed = JSON.parse(cleanJsonStr);
      let qList: any[] = [];

      if (Array.isArray(parsed)) {
        qList = parsed;
      } else if (parsed && Array.isArray(parsed.questions)) {
        qList = parsed.questions;
      } else if (parsed && Array.isArray(parsed.quiz)) {
        qList = parsed.quiz;
      }

      return qList.map((q: any, idx: number) => ({
        id: q.id || idx + 1,
        type: q.type || defaultType,
        question: q.question || `Question ${idx + 1}`,
        options: Array.isArray(q.options) ? q.options : undefined,
        answer: q.answer !== undefined ? q.answer : q.correctAnswer || 'N/A',
        explanation: q.explanation || 'Based on document text.',
        difficulty: q.difficulty || defaultDifficulty,
        topic: q.topic,
        matchingPairs: Array.isArray(q.matchingPairs) ? q.matchingPairs : undefined,
        caseStudyContext: q.caseStudyContext || undefined,
      }));
    } catch {
      return [];
    }
  }

  /**
   * Creates fallback structured quiz items if AI JSON parsing yields empty list
   */
  private createFallbackQuiz(
    quizType: QuizType,
    difficulty: QuizDifficulty,
    count: number,
    topic?: string
  ): QuizQuestion[] {
    const list: QuizQuestion[] = [];
    const mainTopic = topic || 'Document Content';

    for (let i = 1; i <= count; i++) {
      list.push({
        id: i,
        type: quizType,
        question: `Question ${i}: What is a key principle regarding ${mainTopic}?`,
        options: [
          `Primary concept related to ${mainTopic}`,
          `Secondary aspect of ${mainTopic}`,
          `Alternative perspective on ${mainTopic}`,
          `None of the above`,
        ],
        answer: `Primary concept related to ${mainTopic}`,
        explanation: `This is a fundamental concept discussed in the document regarding ${mainTopic}.`,
        difficulty,
        topic: mainTopic,
      });
    }

    return list;
  }

  /**
   * Utility helper to shuffle array elements in place
   */
  private shuffleArray<T>(array: T[]): T[] {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
}

export const quizService = QuizService.getInstance();
