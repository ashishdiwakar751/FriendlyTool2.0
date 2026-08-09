/**
 * AI PDF Quiz Generator Module - Controller
 * Express HTTP controller for handling AI PDF quiz generation requests.
 * Standard ApiResponse format. NEVER exposes internal server file paths, API keys, or raw secrets.
 * Phase 6.18.7 - AI Quiz Generator
 */

import { Request, Response } from 'express';
import { asyncHandler } from '../../../../utils/asyncHandler.js';
import { ApiResponse } from '../../../../utils/ApiResponse.js';
import { ApiError } from '../../../../utils/ApiError.js';
import { HTTP_STATUS } from '../../../../constants/httpStatusCodes.js';
import { quizService, QuizService } from './quiz.service.js';
import { QuizDifficulty, QuizInputFile, QuizOptions, QuizType } from './quiz.types.js';

export class QuizController {
  constructor(private readonly service: QuizService = quizService) {}

  /**
   * HTTP Handler for POST /api/v1/pdf/ai/quiz
   * Accepts multipart/form-data with PDF file and AI quiz parameters.
   */
  public processQuiz = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    let fileUpload: Express.Multer.File | undefined;

    // Retrieve file from Multer request (req.file or single item in req.files)
    if (req.file) {
      fileUpload = req.file;
    } else if (req.files) {
      if (Array.isArray(req.files) && req.files.length > 0) {
        fileUpload = req.files[0];
      } else {
        const filesMap = req.files as { [fieldname: string]: Express.Multer.File[] };
        if (filesMap['file'] && filesMap['file'].length > 0) {
          fileUpload = filesMap['file'][0];
        } else {
          const firstKey = Object.keys(filesMap)[0];
          if (firstKey && filesMap[firstKey].length > 0) {
            fileUpload = filesMap[firstKey][0];
          }
        }
      }
    }

    const {
      provider,
      model,
      quizType,
      difficulty,
      questionCount,
      pages,
      ranges,
      topic,
      language,
      customPrompt,
      content,
      prompt,
      text,
      timeLimitMinutes,
      randomizeQuestions,
      randomizeOptions,
      customFilename,
    } = req.body || {};

    const rawContent = content || prompt || text || topic;

    if (!fileUpload && (!rawContent || typeof rawContent !== 'string' || rawContent.trim().length === 0)) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'No PDF file uploaded or text content/topic provided for quiz generation.'
      );
    }

    const options: QuizOptions = {
      provider: provider || 'gemini',
      model: model || undefined,
      quizType: (quizType as QuizType) || 'mcq',
      difficulty: (difficulty as QuizDifficulty) || 'medium',
      questionCount: questionCount ? parseInt(questionCount.toString(), 10) : 10,
      pages: pages || undefined,
      ranges: ranges || undefined,
      topic: topic || undefined,
      language: language || 'English',
      customPrompt: customPrompt || rawContent || undefined,
      timeLimitMinutes: timeLimitMinutes ? parseInt(timeLimitMinutes.toString(), 10) : undefined,
      randomizeQuestions: randomizeQuestions === 'true' || randomizeQuestions === true,
      randomizeOptions: randomizeOptions === 'true' || randomizeOptions === true,
      customFilename: customFilename || undefined,
      userId: req.user?.id,
      ipAddress: req.ip || req.socket?.remoteAddress,
      device: (req.headers['user-agent'] as string) || undefined,
      browser: (req.headers['user-agent'] as string) || undefined,
    };

    let serviceInput: QuizInputFile | undefined;
    if (fileUpload) {
      serviceInput = {
        originalname: fileUpload.originalname,
        buffer: fileUpload.buffer,
        mimetype: fileUpload.mimetype,
        size: fileUpload.size || fileUpload.buffer.length,
      };
    }

    const result = await this.service.generateQuiz(serviceInput, options);

    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(
        HTTP_STATUS.OK,
        'AI PDF quiz generated successfully.',
        {
          quiz: result.quiz,
          answerKey: result.answerKey,
          explanations: result.explanations,
          quizType: result.quizType,
          difficulty: result.difficulty,
          questionCount: result.questionCount,
          topic: result.topic,
          timeLimitMinutes: result.timeLimitMinutes,
          tokenUsage: result.tokenUsage,
          processingTime: result.processingTimeMs,
          provider: result.provider,
          model: result.model,
          downloadUrl: result.downloadUrl,
          downloadUrls: result.downloadUrls,
          signedDownloadToken: result.downloadToken,
          jobId: result.jobId,
          fileId: result.fileId,
        }
      )
    );
  });
}

export const quizController = new QuizController();
