/**
 * Global Summarization Engine - Service
 * Business logic ONLY.
 * Reuses Global AI Foundation, Gemini Integration, Global OCR Pipeline,
 * Storage Engine, History Engine, Execution Engine, Download Engine.
 * Does NOT duplicate summarization logic.
 * Phase 8.5 — Summarization Engine
 */

import crypto from 'node:crypto';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { AIService } from '../ai.service.js';
import { AIValidatorUtil } from '../ai-validator.util.js';
import { GeminiService } from '../gemini/gemini.service.js';
import { GlobalOcrPipelineService } from '../ocr/ocr.service.js';
import { AIStreamChunk } from '../ai.types.js';
import {
  ISummarizationProviderAdapter,
  ISummarizationRepository,
  ISummarizationService,
} from './summarization.interface.js';
import { summarizationRepository } from './summarization.repository.js';
import {
  SummarizationChunk,
  SummarizationInputFile,
  SummarizationOptions,
  SummarizationProvider,
  SummarizationResult,
  SummarizationValidationResult,
  SummaryType,
} from './summarization.types.js';

const MAX_INPUT_BYTES = 100 * 1024 * 1024; // 100MB

const VALID_PROVIDERS: Set<string> = new Set([
  'gemini',
  'openai',
  'claude',
  'azure',
  'openrouter',
  'local',
]);

const VALID_SUMMARY_TYPES: Set<string> = new Set([
  'short',
  'medium',
  'detailed',
  'executive',
  'bullet_points',
  'key_takeaways',
  'chapter_wise',
  'research_summary',
  'custom',
]);

// ==========================================
// Prompt Builder for Summary Types
// ==========================================

function buildSummarizationPrompt(
  content: string,
  options: SummarizationOptions,
  contextSummary?: string
): string {
  const summaryType = options.summaryType || 'medium';
  let instructions = '';

  switch (summaryType) {
    case 'short':
      instructions =
        'Provide a very concise, high-level summary in 2 to 3 well-written sentences.';
      break;

    case 'medium':
      instructions =
        'Provide a balanced 2 to 4 paragraph overview highlighting the core themes, main findings, and key takeaways.';
      break;

    case 'detailed':
      instructions =
        'Provide a comprehensive, in-depth detailed summary breakdown section by section, preserving crucial nuances and details.';
      break;

    case 'executive':
      instructions =
        'Provide an Executive Summary structured with: \n1. Strategic Overview\n2. Key Highlights & Metrics\n3. Critical Decisions & Risk Factors\n4. Actionable Next Steps.';
      break;

    case 'bullet_points':
      instructions =
        'Synthesize the content into a well-structured list of bullet points grouped by major themes using Markdown list formatting.';
      break;

    case 'key_takeaways':
      instructions =
        'Extract the top crucial takeaways, essential lessons, and key metrics as a clean Markdown bulleted list.';
      break;

    case 'chapter_wise':
      instructions =
        'Organize the summary into clear chapter-wise or section-wise headers (`### Section Name`) with bulleted key details under each section.';
      break;

    case 'research_summary':
      instructions =
        'Structure the summary like an academic research summary featuring:\n- **Abstract / Overview**\n- **Core Methodology / Approach**\n- **Key Findings & Evidence**\n- **Conclusions & Implications**.';
      break;

    case 'custom':
      instructions = options.customPrompt
        ? `Follow these custom summarization instructions:\n${options.customPrompt}`
        : 'Summarize the text comprehensively.';
      break;

    default:
      instructions = 'Summarize the main points clearly.';
      break;
  }

  let prompt = `System Task: You are an expert document summarization AI engine.\n`;
  prompt += `Instructions: ${instructions}\n`;

  if (options.preserveFormatting !== false) {
    prompt += `Formatting Rules: Return the response in clean, standard Markdown format. Retain essential structural elements, headings, bold emphasis, and lists.\n`;
  }

  if (contextSummary) {
    prompt += `\n[Preceding Context / Previous Chunk Summary]:\n${contextSummary}\n`;
  }

  prompt += `\n[Content to Summarize]:\n${content}\n\n`;
  prompt += `Summary:`;

  return prompt;
}

// ==========================================
// Provider Adapters
// ==========================================

class GeminiSummarizationAdapter implements ISummarizationProviderAdapter {
  public readonly provider: SummarizationProvider = 'gemini';
  private geminiService = new GeminiService();

  public async isAvailable(): Promise<boolean> {
    return true;
  }

  public async summarize(
    content: string,
    options: SummarizationOptions
  ): Promise<{ summary: string; promptTokens: number; completionTokens: number }> {
    const prompt = buildSummarizationPrompt(content, options);
    const result = await this.geminiService.execute(prompt, {
      model: options.model || 'gemini-2.5-flash',
      temperature: options.temperature ?? 0.2,
      maxTokens: options.maxTokens,
      timeoutMs: options.timeoutMs ?? 60000,
    });

    return {
      summary: result.text,
      promptTokens: result.usage?.promptTokens || Math.ceil(content.length / 4),
      completionTokens: result.usage?.completionTokens || Math.ceil(result.text.length / 4),
    };
  }
}

class GenericAISummarizationAdapter implements ISummarizationProviderAdapter {
  private aiService = new AIService();

  constructor(public readonly provider: SummarizationProvider) {}

  public async isAvailable(): Promise<boolean> {
    return true;
  }

  public async summarize(
    content: string,
    options: SummarizationOptions
  ): Promise<{ summary: string; promptTokens: number; completionTokens: number }> {
    const prompt = buildSummarizationPrompt(content, options);
    const result = await this.aiService.execute(prompt, {
      provider: this.provider,
      model: options.model,
      temperature: options.temperature ?? 0.2,
      maxTokens: options.maxTokens,
      timeoutMs: options.timeoutMs ?? 60000,
    });

    return {
      summary: result.text,
      promptTokens: result.usage?.promptTokens || Math.ceil(content.length / 4),
      completionTokens: result.usage?.completionTokens || Math.ceil(result.text.length / 4),
    };
  }
}

// ==========================================
// Summarization Service Implementation
// ==========================================

export class SummarizationService implements ISummarizationService {
  private static instance: SummarizationService;
  private validator = new AIValidatorUtil();
  private ocrPipeline = new GlobalOcrPipelineService();
  private downloadService = new DownloadService();
  private providerAdapters = new Map<SummarizationProvider, ISummarizationProviderAdapter>();

  private constructor(
    private readonly repository: ISummarizationRepository = summarizationRepository
  ) {
    this.registerAdapters();
  }

  public static getInstance(): SummarizationService {
    if (!SummarizationService.instance) {
      SummarizationService.instance = new SummarizationService();
    }
    return SummarizationService.instance;
  }

  private registerAdapters(): void {
    this.providerAdapters.set('gemini', new GeminiSummarizationAdapter());
    this.providerAdapters.set('openai', new GenericAISummarizationAdapter('openai'));
    this.providerAdapters.set('claude', new GenericAISummarizationAdapter('claude'));
    this.providerAdapters.set('azure', new GenericAISummarizationAdapter('azure'));
    this.providerAdapters.set('openrouter', new GenericAISummarizationAdapter('openrouter'));
    this.providerAdapters.set('local', new GenericAISummarizationAdapter('local'));
  }

  /**
   * Validates summarization request parameters and input content
   */
  public async validateRequest(
    contentOrFile: string | SummarizationInputFile | SummarizationInputFile[],
    options: SummarizationOptions
  ): Promise<SummarizationValidationResult> {
    const errors: string[] = [];

    if (!contentOrFile) {
      errors.push('Input content or file is empty.');
    } else if (typeof contentOrFile === 'string') {
      if (contentOrFile.trim().length === 0) {
        errors.push('Empty text content provided for summarization.');
      }
      if (Buffer.byteLength(contentOrFile, 'utf-8') > MAX_INPUT_BYTES) {
        errors.push('Input content exceeds maximum allowed limit of 100MB.');
      }
    } else if (Array.isArray(contentOrFile)) {
      if (contentOrFile.length === 0) {
        errors.push('No input files provided.');
      }
      const totalSize = contentOrFile.reduce((acc, f) => acc + (f.size || f.buffer?.length || 0), 0);
      if (totalSize > MAX_INPUT_BYTES) {
        errors.push('Total uploaded files size exceeds maximum limit of 100MB.');
      }
    } else {
      if ((contentOrFile.size || contentOrFile.buffer?.length || 0) > MAX_INPUT_BYTES) {
        errors.push('Uploaded file size exceeds maximum limit of 100MB.');
      }
    }

    const provider = options.provider || 'gemini';
    if (!VALID_PROVIDERS.has(provider.toLowerCase())) {
      errors.push(`Invalid AI provider: '${provider}'.`);
    }

    const summaryType = options.summaryType || 'medium';
    if (!VALID_SUMMARY_TYPES.has(summaryType.toLowerCase())) {
      errors.push(`Unsupported summary type: '${summaryType}'.`);
    }

    if (options.model) {
      const modelVal = this.validator.validateModel(provider, options.model);
      if (!modelVal.isValid) {
        errors.push(...modelVal.errors);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Resolves target provider or falls back to 'gemini'
   */
  public routeProvider(providerName?: string): SummarizationProvider {
    if (providerName && VALID_PROVIDERS.has(providerName.toLowerCase())) {
      return providerName.toLowerCase() as SummarizationProvider;
    }
    return 'gemini';
  }

  /**
   * Main Summarization Execution Workflow
   */
  public async summarize(
    input: string | SummarizationInputFile | SummarizationInputFile[],
    options: SummarizationOptions,
    contextInfo?: { userId?: string; ipAddress?: string; device?: string; browser?: string }
  ): Promise<SummarizationResult> {
    const startTime = Date.now();

    // 1. Validate Input
    const validation = await this.validateRequest(input, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Summarization request validation failed: ${validation.errors.join('; ')}`
      );
    }

    // 2. Extract Text
    const { rawText, source, originalFilename, fileSize } = await this.extractTextFromInput(input, options);
    const provider = this.routeProvider(options.provider);
    const summaryType: SummaryType = options.summaryType || 'medium';
    const model = options.model || (provider === 'gemini' ? 'gemini-2.5-flash' : 'default');

    // 3. Create DB Job Record
    const jobId = `sum_${crypto.randomUUID()}`;
    await this.repository.createJob({
      jobId,
      userId: contextInfo?.userId || null,
      source,
      provider,
      model,
      summaryType,
      status: 'processing',
      progress: 5,
      options: options as Record<string, unknown>,
    });

    try {
      // 4. Chunking & Context Preservation
      const chunks = this.chunkText(
        rawText,
        options.chunkSize || 3000,
        options.chunkOverlap || 300
      );

      let finalSummary = '';
      let promptTokensTotal = 0;
      let completionTokensTotal = 0;
      let hierarchicalPasses = 1;

      // 5. Hierarchical / Multi-pass Summarization
      if (chunks.length === 1) {
        const passResult = await this.summarizeChunkWithFallback(rawText, options, provider);
        finalSummary = passResult.summary;
        promptTokensTotal += passResult.promptTokens;
        completionTokensTotal += passResult.completionTokens;
      } else {
        // Multi-pass map-reduce summarization across chunks
        const intermediateSummaries: string[] = [];
        let runningContext = '';

        for (let i = 0; i < chunks.length; i++) {
          const chunk = chunks[i];
          const prompt = buildSummarizationPrompt(chunk.text, { ...options, summaryType: 'bullet_points' }, runningContext);
          
          const passResult = await this.summarizeChunkWithFallback(chunk.text, { ...options, customPrompt: prompt }, provider);
          
          chunk.summaryText = passResult.summary;
          intermediateSummaries.push(`### Section ${i + 1}\n${passResult.summary}`);
          runningContext = passResult.summary.substring(0, 500);

          promptTokensTotal += passResult.promptTokens;
          completionTokensTotal += passResult.completionTokens;

          const progress = Math.min(85, Math.floor(((i + 1) / chunks.length) * 80));
          await this.repository.updateJobStatus(jobId, 'processing', {
            progress,
            processedChunks: i + 1,
            totalChunks: chunks.length,
          });
        }

        // Final Hierarchical Synthesis Pass
        hierarchicalPasses = 2;
        const combinedIntermediateText = intermediateSummaries.join('\n\n');
        const synthesisPrompt = buildSummarizationPrompt(
          combinedIntermediateText,
          options
        );

        const synthesisResult = await this.summarizeChunkWithFallback(
          combinedIntermediateText,
          { ...options, customPrompt: synthesisPrompt },
          provider
        );

        finalSummary = synthesisResult.summary;
        promptTokensTotal += synthesisResult.promptTokens;
        completionTokensTotal += synthesisResult.completionTokens;
      }

      // 6. Output Storage & Signed Download Token Generation
      let downloadUrl: string | undefined;
      let signedDownloadToken: string | undefined;

      const storage = StorageFactory.getStorageEngine();
      const outputBuffer = Buffer.from(finalSummary, 'utf-8');
      const filename = options.outputFilename || `summary_${summaryType}_${Date.now()}.md`;

      const uploadRes = await storage.uploadFile(outputBuffer, filename, 'text/markdown; charset=utf-8');
      downloadUrl = uploadRes.url;

      const downloadTokenObj = this.downloadService.generateSignedToken({
        fileId: jobId,
        filename,
        path: uploadRes.path,
        mimeType: 'text/markdown',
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

      // 7. Update Database Job & Records
      await this.repository.updateJobStatus(jobId, 'completed', {
        progress: 100,
        tokenUsage,
        completedAt: new Date(),
      });

      await this.repository.createUsageRecord({
        provider,
        model,
        summaryType,
        promptTokens: promptTokensTotal,
        completionTokens: completionTokensTotal,
        totalTokens: tokenUsage.totalTokens,
        durationMs,
        status: 'completed',
        userId: contextInfo?.userId || null,
      });

      await this.repository.createHistoryRecord({
        userId: contextInfo?.userId || null,
        toolName: 'Global Summarization Engine',
        source,
        provider,
        model,
        summaryType,
        inputCharCount: rawText.length,
        outputCharCount: finalSummary.length,
        processingTimeMs: durationMs,
        tokenUsage,
        outputSummary: finalSummary.substring(0, 250),
        downloadUrl,
        ipAddress: contextInfo?.ipAddress || null,
        device: contextInfo?.device || null,
        browser: contextInfo?.browser || null,
      });

      return {
        jobId,
        summary: finalSummary,
        summaryType,
        provider,
        model,
        tokenUsage,
        processingTimeMs: durationMs,
        metadata: {
          source,
          inputCharCount: rawText.length,
          outputCharCount: finalSummary.length,
          totalChunks: chunks.length,
          hierarchicalPasses,
          formattingPreserved: options.preserveFormatting !== false,
          fileSize,
          originalFilename,
        },
        downloadUrl,
        signedDownloadToken,
        chunks,
      };
    } catch (err: any) {
      await this.repository.updateJobStatus(jobId, 'failed', {
        error: err.message || 'Summarization failed',
      });
      throw err;
    }
  }

  /**
   * Stream Summarization Output
   */
  public async *streamSummarize(
    input: string | SummarizationInputFile | SummarizationInputFile[],
    options: SummarizationOptions
  ): AsyncIterable<AIStreamChunk> {
    const { rawText } = await this.extractTextFromInput(input, options);
    const providerName = this.routeProvider(options.provider);
    const aiService = new AIService();
    const prompt = buildSummarizationPrompt(rawText, options);

    yield* aiService.stream(prompt, {
      provider: providerName,
      model: options.model,
      temperature: options.temperature ?? 0.2,
      maxTokens: options.maxTokens,
    });
  }

  /**
   * Intelligent Text Chunking with Overlap for Long Documents
   */
  public chunkText(text: string, maxChunkTokens = 3000, overlapTokens = 300): SummarizationChunk[] {
    const charsPerToken = 4;
    const chunkSizeChars = maxChunkTokens * charsPerToken;
    const overlapChars = overlapTokens * charsPerToken;

    if (text.length <= chunkSizeChars) {
      return [
        {
          id: `chunk_1`,
          index: 0,
          totalChunks: 1,
          text,
          startChar: 0,
          endChar: text.length,
          tokenCount: Math.ceil(text.length / charsPerToken),
        },
      ];
    }

    const chunks: SummarizationChunk[] = [];
    let start = 0;
    let index = 0;

    while (start < text.length) {
      let end = start + chunkSizeChars;
      if (end < text.length) {
        // Try to snap to nearest paragraph or sentence boundary
        const lastPara = text.lastIndexOf('\n\n', end);
        if (lastPara > start + chunkSizeChars * 0.6) {
          end = lastPara + 2;
        } else {
          const lastSentence = text.lastIndexOf('. ', end);
          if (lastSentence > start + chunkSizeChars * 0.6) {
            end = lastSentence + 2;
          }
        }
      } else {
        end = text.length;
      }

      const chunkText = text.substring(start, end);
      chunks.push({
        id: `chunk_${index + 1}`,
        index,
        totalChunks: 0, // updated after loop
        text: chunkText,
        startChar: start,
        endChar: end,
        tokenCount: Math.ceil(chunkText.length / charsPerToken),
      });

      start = end - overlapChars;
      index++;
    }

    chunks.forEach((c) => (c.totalChunks = chunks.length));
    return chunks;
  }

  /**
   * Helper to summarize a chunk with retries and provider fallbacks
   */
  private async summarizeChunkWithFallback(
    text: string,
    options: SummarizationOptions,
    primaryProvider: SummarizationProvider
  ): Promise<{ summary: string; promptTokens: number; completionTokens: number }> {
    const providersToTry: SummarizationProvider[] = [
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
          return await adapter.summarize(text, { ...options, provider });
        } catch (err: any) {
          lastError = err;
          await new Promise((res) => setTimeout(res, 500 * (attempt + 1)));
        }
      }
    }

    throw new ApiError(
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      `Summarization failed across providers [${uniqueProviders.join(', ')}]: ${
        lastError?.message || 'Unknown error'
      }`
    );
  }

  /**
   * Extract plain text from string or file inputs (uses Global OCR Pipeline if image/PDF)
   */
  private async extractTextFromInput(
    input: string | SummarizationInputFile | SummarizationInputFile[],
    options: SummarizationOptions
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
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid file input for summarization.');
    }

    const mimetype = file.mimetype.toLowerCase();
    let rawText = '';
    let source = options.source || 'document';

    if (mimetype.includes('pdf') || mimetype.includes('image')) {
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
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Could not extract text content from the provided file.'
      );
    }

    return {
      rawText,
      source,
      originalFilename: file.originalname,
      fileSize: file.size,
    };
  }
}

export const summarizationService = SummarizationService.getInstance();
