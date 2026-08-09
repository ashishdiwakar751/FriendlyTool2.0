/**
 * AI PDF Quiz Generator Module - Types
 * Types and interface data contracts for AI PDF Quiz Generation.
 * Phase 6.18.7 - AI Quiz Generator
 */

import { AIProvider, AITokenUsage } from '../ai.types.js';

export type QuizType =
  | 'mcq'
  | 'multiple_choice'
  | 'multiple-choice'
  | 'true_false'
  | 'true-false'
  | 'fill_in_blanks'
  | 'fill-in-the-blanks'
  | 'short_answer'
  | 'short-answer'
  | 'long_answer'
  | 'long-answer'
  | 'one_word'
  | 'one-word'
  | 'match_following'
  | 'match-the-following'
  | 'case_study'
  | 'case-study'
  | 'mixed'
  | 'custom_prompt'
  | 'custom-prompt';

export type QuizDifficulty = 'easy' | 'medium' | 'hard' | 'adaptive';

export interface MatchingPair {
  left: string;
  right: string;
}

export interface QuizQuestion {
  id: number | string;
  type: QuizType;
  question: string;
  options?: string[];
  answer: string | string[] | MatchingPair[];
  explanation: string;
  difficulty?: QuizDifficulty;
  topic?: string;
  points?: number;
  matchingPairs?: MatchingPair[];
  caseStudyContext?: string;
}

export interface AnswerKeyItem {
  questionId: number | string;
  question: string;
  correctAnswer: string | string[] | MatchingPair[];
  explanation: string;
}

export interface QuizExplanationItem {
  questionId: number | string;
  explanation: string;
}

export interface QuizInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface QuizOptions {
  provider?: AIProvider;
  model?: string;
  quizType?: QuizType;
  difficulty?: QuizDifficulty;
  questionCount?: number;
  pages?: string | number[];
  ranges?: string;
  topic?: string;
  language?: string;
  customPrompt?: string;
  timeLimitMinutes?: number;
  randomizeQuestions?: boolean;
  randomizeOptions?: boolean;
  customFilename?: string;
  userId?: string;
  ipAddress?: string;
  device?: string;
  browser?: string;
}

export interface ContentLocationResult {
  extractedText: string;
  referencedPages: number[];
  targetContent: string;
}

export interface QuizValidationResult {
  isValid: boolean;
  errors: string[];
  pageCount?: number;
}

export interface QuizResult {
  quiz: QuizQuestion[];
  answerKey: AnswerKeyItem[];
  explanations: QuizExplanationItem[];
  quizType: QuizType;
  difficulty: QuizDifficulty;
  questionCount: number;
  topic?: string;
  timeLimitMinutes?: number;
  tokenUsage: AITokenUsage;
  processingTimeMs: number;
  provider: AIProvider;
  model: string;
  downloadUrl: string;
  downloadUrls: {
    json: string;
    md: string;
    pdf: string;
  };
  downloadToken: string;
  jobId: string;
  fileId?: string;
  chunksProcessed: number;
  pageCount: number;
}
