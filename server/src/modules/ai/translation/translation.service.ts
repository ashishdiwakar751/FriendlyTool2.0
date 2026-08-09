/**
 * Global Translation Engine - Service
 * Business logic ONLY.
 * Reuses Global AI Foundation, Gemini Integration, Global OCR Pipeline,
 * PDF Foundation, Image Foundation, Storage Engine, History Engine, Execution Engine, Download Engine.
 * Does NOT duplicate translation logic.
 * Phase 8.4 — Translation Engine
 */

import crypto from 'node:crypto';
import path from 'node:path';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { AIService } from '../ai.service.js';
import { AIValidatorUtil } from '../ai-validator.util.js';
import { GeminiService } from '../gemini/gemini.service.js';
import { GlobalOcrPipelineService } from '../ocr/ocr.service.js';
import { ITranslationProviderAdapter, ITranslationRepository, ITranslationService } from './translation.interface.js';
import { translationRepository } from './translation.repository.js';
import {
  LanguageInfo,
  TranslationChunk,
  TranslationGlossary,
  TranslationInputFile,
  TranslationOptions,
  TranslationProvider,
  TranslationResult,
  TranslationValidationResult,
} from './translation.types.js';

// ==========================================
// Supported Languages & RTL Registry
// ==========================================

const RTL_LANGUAGES = new Set([
  'ar', 'he', 'fa', 'ur', 'yi', 'sd', 'ps', 'ug', 'ckb', 'syr', 'dv',
  'arabic', 'hebrew', 'persian', 'urdu', 'yiddish', 'pashto'
]);

const LANGUAGE_CATALOG: Record<string, LanguageInfo> = {
  en: { code: 'en', name: 'English', nativeName: 'English', isRTL: false, script: 'Latin' },
  es: { code: 'es', name: 'Spanish', nativeName: 'Español', isRTL: false, script: 'Latin' },
  fr: { code: 'fr', name: 'French', nativeName: 'Français', isRTL: false, script: 'Latin' },
  de: { code: 'de', name: 'German', nativeName: 'Deutsch', isRTL: false, script: 'Latin' },
  zh: { code: 'zh', name: 'Chinese (Simplified)', nativeName: '简体中文', isRTL: false, script: 'Han' },
  ja: { code: 'ja', name: 'Japanese', nativeName: '日本語', isRTL: false, script: 'Kana/Kanji' },
  ko: { code: 'ko', name: 'Korean', nativeName: '한국어', isRTL: false, script: 'Hangul' },
  ar: { code: 'ar', name: 'Arabic', nativeName: 'العربية', isRTL: true, script: 'Arabic' },
  he: { code: 'he', name: 'Hebrew', nativeName: 'עברית', isRTL: true, script: 'Hebrew' },
  ru: { code: 'ru', name: 'Russian', nativeName: 'Русский', isRTL: false, script: 'Cyrillic' },
  hi: { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', isRTL: false, script: 'Devanagari' },
  pt: { code: 'pt', name: 'Portuguese', nativeName: 'Português', isRTL: false, script: 'Latin' },
  it: { code: 'it', name: 'Italian', nativeName: 'Italiano', isRTL: false, script: 'Latin' },
  nl: { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', isRTL: false, script: 'Latin' },
  tr: { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', isRTL: false, script: 'Latin' },
  ur: { code: 'ur', name: 'Urdu', nativeName: 'اردو', isRTL: true, script: 'Arabic' },
  fa: { code: 'fa', name: 'Persian', nativeName: 'فارسی', isRTL: true, script: 'Arabic' },
  vi: { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', isRTL: false, script: 'Latin' },
  th: { code: 'th', name: 'Thai', nativeName: 'ไทย', isRTL: false, script: 'Thai' },
  uk: { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', isRTL: false, script: 'Cyrillic' },
};

// ==========================================
// Provider Adapters
// ==========================================

class GeminiTranslationAdapter implements ITranslationProviderAdapter {
  public readonly provider: TranslationProvider = 'gemini';
  private geminiService = new GeminiService();

  public async isAvailable(): Promise<boolean> {
    return true;
  }

  public async translate(
    content: string,
    options: TranslationOptions
  ): Promise<{ text: string; promptTokens: number; completionTokens: number }> {
    const prompt = buildTranslationPrompt(content, options);
    const result = await this.geminiService.execute(prompt, {
      model: options.model || 'gemini-2.5-flash',
      temperature: options.temperature ?? 0.3,
      maxTokens: options.maxTokens,
      timeoutMs: options.timeoutMs ?? 60000,
    });

    return {
      text: result.text,
      promptTokens: result.usage?.promptTokens || Math.ceil(content.length / 4),
      completionTokens: result.usage?.completionTokens || Math.ceil(result.text.length / 4),
    };
  }
}

class GenericAITranslationAdapter implements ITranslationProviderAdapter {
  private aiService = new AIService();

  constructor(public readonly provider: TranslationProvider) {}

  public async isAvailable(): Promise<boolean> {
    return true;
  }

  public async translate(
    content: string,
    options: TranslationOptions
  ): Promise<{ text: string; promptTokens: number; completionTokens: number }> {
    const prompt = buildTranslationPrompt(content, options);
    const result = await this.aiService.execute(prompt, {
      provider: this.provider,
      model: options.model,
      temperature: options.temperature ?? 0.3,
      maxTokens: options.maxTokens,
      timeoutMs: options.timeoutMs ?? 60000,
    });

    return {
      text: result.text,
      promptTokens: result.usage?.promptTokens || Math.ceil(content.length / 4),
      completionTokens: result.usage?.completionTokens || Math.ceil(result.text.length / 4),
    };
  }
}

function buildTranslationPrompt(content: string, options: TranslationOptions): string {
  const glossarySection = formatGlossaryPrompt(options.glossary);
  const formattingInstruction = options.preserveFormatting !== false
    ? 'CRITICAL: Preserve all original formatting, HTML tags, Markdown symbols, line breaks, placeholders (e.g. {var}), and code blocks exactly as in the source.'
    : '';
  const contextSection = options.contextWindow ? `Context Information: ${options.contextWindow}\n` : '';

  return `You are a professional universal translator.
Translate the following source text into target language: "${options.targetLanguage}".
Source Language: ${options.sourceLanguage || 'Auto-detect'}

${contextSection}${glossarySection}${formattingInstruction}
Output ONLY the translated content without meta-explanations or headers.

Source Text:
${content}`;
}

function formatGlossaryPrompt(glossary?: TranslationGlossary | Record<string, string>): string {
  if (!glossary) return '';
  const termsMap = 'terms' in glossary ? glossary.terms : glossary;
  const entries = Object.entries(termsMap);
  if (entries.length === 0) return '';

  const list = entries.map(([src, tgt]) => `  - "${src}" -> "${tgt}"`).join('\n');
  return `Preserve Terminology / Glossary:\n${list}\n\n`;
}

// ==========================================
// Translation Engine Service
// ==========================================

export class TranslationService implements ITranslationService {
  private static instance: TranslationService;
  private repository: ITranslationRepository;
  private aiService: AIService;
  private aiValidator: AIValidatorUtil;
  private ocrPipeline: GlobalOcrPipelineService;
  private downloadService: DownloadService;
  private providerAdapters: Map<TranslationProvider, ITranslationProviderAdapter>;

  constructor(repository?: ITranslationRepository) {
    this.repository = repository || translationRepository;
    this.aiService = new AIService();
    this.aiValidator = new AIValidatorUtil();
    this.ocrPipeline = GlobalOcrPipelineService.getInstance();
    this.downloadService = DownloadService.getInstance();

    this.providerAdapters = new Map<TranslationProvider, ITranslationProviderAdapter>([
      ['gemini', new GeminiTranslationAdapter()],
      ['openai', new GenericAITranslationAdapter('openai')],
      ['claude', new GenericAITranslationAdapter('claude')],
      ['azure', new GenericAITranslationAdapter('azure')],
      ['openrouter', new GenericAITranslationAdapter('openrouter')],
      ['local', new GenericAITranslationAdapter('local')],
    ]);
  }

  public static getInstance(): TranslationService {
    if (!TranslationService.instance) {
      TranslationService.instance = new TranslationService();
    }
    return TranslationService.instance;
  }

  /**
   * Validate request inputs and options
   */
  public async validateRequest(
    contentOrFile: string | TranslationInputFile | TranslationInputFile[],
    options: TranslationOptions
  ): Promise<TranslationValidationResult> {
    const errors: string[] = [];

    if (!options || !options.targetLanguage || options.targetLanguage.trim().length === 0) {
      errors.push('Target language is required.');
    }

    // Input validation
    if (!contentOrFile) {
      errors.push('Translation content or file input is required.');
    } else if (typeof contentOrFile === 'string') {
      if (contentOrFile.trim().length === 0) {
        errors.push('Content string cannot be empty.');
      }
      if (contentOrFile.length > 100 * 1024 * 1024) {
        errors.push('Content exceeds maximum allowable size limit of 100MB.');
      }
    } else if (Array.isArray(contentOrFile)) {
      if (contentOrFile.length === 0) {
        errors.push('File array cannot be empty.');
      }
      const totalSize = contentOrFile.reduce((acc, f) => acc + (f.size || 0), 0);
      if (totalSize > 100 * 1024 * 1024) {
        errors.push('Total file payload size exceeds 100MB max limit.');
      }
    } else {
      if ((contentOrFile as TranslationInputFile).size > 100 * 1024 * 1024) {
        errors.push('File size exceeds maximum allowable limit of 100MB.');
      }
    }

    // Provider check
    const provider = this.routeProvider(options.provider);
    if (!this.providerAdapters.has(provider)) {
      errors.push(`Unsupported translation provider: '${options.provider}'.`);
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Determine Provider
   */
  public routeProvider(providerName?: string): TranslationProvider {
    if (!providerName) return 'gemini';
    const normalized = providerName.toLowerCase().trim();
    if (this.providerAdapters.has(normalized as TranslationProvider)) {
      return normalized as TranslationProvider;
    }
    return 'gemini';
  }

  /**
   * Detect source language from text Unicode script or AI call
   */
  public async detectLanguage(text: string): Promise<LanguageInfo> {
    if (!text || text.trim().length === 0) {
      return LANGUAGE_CATALOG.en;
    }

    // Script checking for quick local detection
    if (/[\u0600-\u06FF\u0750-\u077F]/.test(text)) {
      return LANGUAGE_CATALOG.ar;
    }
    if (/[\u0590-\u05FF]/.test(text)) {
      return LANGUAGE_CATALOG.he;
    }
    if (/[\u4E00-\u9FFF]/.test(text)) {
      return LANGUAGE_CATALOG.zh;
    }
    if (/[\u3040-\u30FF]/.test(text)) {
      return LANGUAGE_CATALOG.ja;
    }
    if (/[\uAC00-\uD7AF]/.test(text)) {
      return LANGUAGE_CATALOG.ko;
    }
    if (/[\u0400-\u04FF]/.test(text)) {
      return LANGUAGE_CATALOG.ru;
    }
    if (/[\u0900-\u097F]/.test(text)) {
      return LANGUAGE_CATALOG.hi;
    }

    return LANGUAGE_CATALOG.en;
  }

  /**
   * Break large content into manageable chunks while preserving sentence boundaries
   */
  public chunkText(text: string, maxChunkSize: number = 4000, overlap: number = 200): TranslationChunk[] {
    if (!text || text.length <= maxChunkSize) {
      return [
        {
          id: crypto.randomUUID(),
          index: 0,
          totalChunks: 1,
          text,
          startChar: 0,
          endChar: text.length,
          tokenCount: Math.ceil(text.length / 4),
        },
      ];
    }

    const chunks: TranslationChunk[] = [];
    let start = 0;
    let index = 0;

    while (start < text.length) {
      let end = Math.min(start + maxChunkSize, text.length);

      if (end < text.length) {
        // Try breaking at paragraph or sentence boundary
        const lastBreak = Math.max(
          text.lastIndexOf('\n\n', end),
          text.lastIndexOf('\n', end),
          text.lastIndexOf('. ', end),
          text.lastIndexOf('? ', end),
          text.lastIndexOf('! ', end)
        );

        if (lastBreak > start + maxChunkSize / 2) {
          end = lastBreak + 1;
        }
      }

      const chunkText = text.substring(start, end);
      chunks.push({
        id: crypto.randomUUID(),
        index,
        totalChunks: 0,
        text: chunkText,
        startChar: start,
        endChar: end,
        tokenCount: Math.ceil(chunkText.length / 4),
      });

      start = end > overlap ? end - overlap : end;
      index++;
    }

    chunks.forEach((c) => {
      c.totalChunks = chunks.length;
    });

    return chunks;
  }

  /**
   * Main Translation Entry Point
   */
  public async translate(
    input: string | TranslationInputFile | TranslationInputFile[],
    options: TranslationOptions,
    contextInfo?: { userId?: string; ipAddress?: string; device?: string; browser?: string }
  ): Promise<TranslationResult> {
    const startTime = Date.now();

    // 1. Validation
    const validation = await this.validateRequest(input, options);
    if (!validation.isValid) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Translation Validation Error: ${validation.errors.join(' | ')}`);
    }

    // 2. Extract plain text content from input (documents/images use OCR/pdf extractor automatically)
    const { rawText, source, originalFilename, fileSize } = await this.extractTextFromInput(input, options);

    // 3. Detect source language if set to auto
    let sourceLanguage = options.sourceLanguage || 'auto';
    let detectedInfo: LanguageInfo | undefined;
    if (sourceLanguage === 'auto' || sourceLanguage === 'auto-detect') {
      detectedInfo = await this.detectLanguage(rawText);
      sourceLanguage = detectedInfo.code;
    }

    const isRTL = RTL_LANGUAGES.has(options.targetLanguage.toLowerCase().trim());
    const provider = this.routeProvider(options.provider);
    const model = options.model || (provider === 'gemini' ? 'gemini-2.5-flash' : 'default');

    // 4. Create DB Job Record
    const jobId = `tr_${crypto.randomUUID().replace(/-/g, '')}`;
    await this.repository.createJob({
      jobId,
      userId: contextInfo?.userId || null,
      source,
      provider,
      model,
      sourceLanguage,
      targetLanguage: options.targetLanguage,
      status: 'processing',
      progress: 10,
      startedAt: new Date(),
      options: options as unknown as Record<string, unknown>,
    });

    try {
      // 5. Chunk text
      const chunkSize = options.chunkSize || 4000;
      const chunks = this.chunkText(rawText, chunkSize, options.chunkOverlap || 100);

      // 6. Execute translation across chunks with retry and fallback policy
      let translatedTextCombined = '';
      let promptTokensTotal = 0;
      let completionTokensTotal = 0;

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        const chunkResult = await this.translateChunkWithFallback(chunk.text, options, provider);
        chunk.translatedText = chunkResult.text;
        translatedTextCombined += (i > 0 ? '\n' : '') + chunkResult.text;
        promptTokensTotal += chunkResult.promptTokens;
        completionTokensTotal += chunkResult.completionTokens;

        // Update progress
        const progress = Math.min(90, Math.round(((i + 1) / chunks.length) * 80) + 10);
        await this.repository.updateJobStatus(jobId, 'processing', {
          progress,
          processedChunks: i + 1,
          totalChunks: chunks.length,
        });
      }

      // 7. Store Output File if requested or for history download
      let downloadUrl: string | undefined;
      let signedDownloadToken: string | undefined;

      const storage = StorageFactory.getStorageEngine();
      const outputBuffer = Buffer.from(translatedTextCombined, 'utf-8');
      const filename = options.outputFilename || `translated_${options.targetLanguage}_${Date.now()}.txt`;

      const uploadRes = await storage.uploadFile(outputBuffer, filename, 'text/plain; charset=utf-8');
      downloadUrl = uploadRes.url;

      const downloadTokenObj = this.downloadService.generateSignedToken({
        fileId: jobId,
        filename,
        path: uploadRes.path,
        mimeType: 'text/plain',
        size: outputBuffer.length,
        expiresInSeconds: 86400,
      });
      signedDownloadToken = downloadTokenObj.token;

      const durationMs = Date.now() - startTime;
      const tokenUsage = {
        promptTokens: promptTokensTotal,
        completionTokens: completionTokensTotal,
        totalTokens: promptTokensTotal + completionTokensTotal,
      };

      // 8. Update DB Job status & create Usage and History records
      await this.repository.updateJobStatus(jobId, 'completed', {
        progress: 100,
        tokenUsage,
        completedAt: new Date(),
      });

      await this.repository.createUsageRecord({
        provider,
        model,
        sourceLanguage,
        targetLanguage: options.targetLanguage,
        promptTokens: promptTokensTotal,
        completionTokens: completionTokensTotal,
        totalTokens: tokenUsage.totalTokens,
        durationMs,
        status: 'completed',
        userId: contextInfo?.userId || null,
      });

      await this.repository.createHistoryRecord({
        userId: contextInfo?.userId || null,
        toolName: 'Global Translation Engine',
        source,
        provider,
        model,
        sourceLanguage,
        targetLanguage: options.targetLanguage,
        inputCharCount: rawText.length,
        outputCharCount: translatedTextCombined.length,
        processingTimeMs: durationMs,
        tokenUsage,
        outputSummary: translatedTextCombined.substring(0, 200),
        downloadUrl,
        ipAddress: contextInfo?.ipAddress || null,
        device: contextInfo?.device || null,
        browser: contextInfo?.browser || null,
      });

      const glossaryTermsApplied = options.glossary
        ? Object.keys('terms' in options.glossary ? options.glossary.terms : options.glossary).length
        : 0;

      return {
        jobId,
        sourceLanguage,
        targetLanguage: options.targetLanguage,
        translatedContent: translatedTextCombined,
        tokenUsage,
        processingTimeMs: durationMs,
        provider,
        model,
        metadata: {
          source,
          detectedLanguage: detectedInfo?.name,
          isRTL,
          unicodeSupported: true,
          totalChunks: chunks.length,
          formattingPreserved: options.preserveFormatting !== false,
          glossaryTermsApplied,
          fileSize,
          originalFilename,
        },
        downloadUrl,
        signedDownloadToken,
        chunks,
      };
    } catch (err: any) {
      await this.repository.updateJobStatus(jobId, 'failed', {
        error: err.message || 'Translation failed',
      });
      throw err;
    }
  }

  /**
   * Helper to translate a chunk with retry and fallback providers
   */
  private async translateChunkWithFallback(
    text: string,
    options: TranslationOptions,
    primaryProvider: TranslationProvider
  ): Promise<{ text: string; promptTokens: number; completionTokens: number }> {
    const providersToTry: TranslationProvider[] = [
      primaryProvider,
      ...(options.fallbackProviders || []),
      'gemini', // ultimate fallback
    ];

    const uniqueProviders = Array.from(new Set(providersToTry));
    let lastError: Error | null = null;

    for (const provider of uniqueProviders) {
      const adapter = this.providerAdapters.get(provider);
      if (!adapter) continue;

      const maxRetries = options.maxRetries ?? 2;
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          return await adapter.translate(text, { ...options, provider });
        } catch (err: any) {
          lastError = err;
          // Short pause before retry
          await new Promise((res) => setTimeout(res, 500 * (attempt + 1)));
        }
      }
    }

    throw new ApiError(
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      `Translation failed across providers [${uniqueProviders.join(', ')}]: ${lastError?.message || 'Unknown error'}`
    );
  }

  /**
   * Extract plain text from string or file inputs (uses OCR pipeline if image/PDF)
   */
  private async extractTextFromInput(
    input: string | TranslationInputFile | TranslationInputFile[],
    options: TranslationOptions
  ): Promise<{ rawText: string; source: any; originalFilename?: string; fileSize?: number }> {
    if (typeof input === 'string') {
      return {
        rawText: input,
        source: options.source || 'text',
        fileSize: input.length,
      };
    }

    const file = Array.isArray(input) ? input[0] : input;
    if (!file || !file.buffer) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid file input for translation.');
    }

    const mimetype = file.mimetype.toLowerCase();
    let rawText = '';
    let source = options.source || 'document';

    if (mimetype.includes('pdf') || mimetype.includes('image')) {
      // Re-use Global OCR Pipeline to extract structured text from images/PDFs
      source = mimetype.includes('pdf') ? 'pdf' : 'image';
      const ocrResult = await this.ocrPipeline.processPipeline([file], {
        source,
        provider: 'tesseract',
        autoLanguageDetect: true,
      });
      rawText = ocrResult.extractedText || '';
    } else {
      rawText = file.buffer.toString('utf-8');
    }

    if (!rawText || rawText.trim().length === 0) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Could not extract text content from the uploaded file.');
    }

    return {
      rawText,
      source,
      originalFilename: file.originalname,
      fileSize: file.size,
    };
  }
}

export const translationService = TranslationService.getInstance();
