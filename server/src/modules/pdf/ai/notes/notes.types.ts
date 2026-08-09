/**
 * AI PDF Notes Generator Module - Types
 * Types and interface data contracts for AI PDF Study Notes Generation.
 * Phase 6.18.6 - AI Notes Generator
 */

import { AIProvider, AITokenUsage } from '../ai.types.js';

export type NoteType =
  | 'study_notes'
  | 'revision_notes'
  | 'lecture_notes'
  | 'research_notes'
  | 'key_concepts'
  | 'formula_sheet'
  | 'cheat_sheet'
  | 'flashcard_notes'
  | 'mind_map_outline'
  | 'custom_prompt'
  | 'study-notes'
  | 'revision-notes'
  | 'lecture-notes'
  | 'research-notes'
  | 'key-concepts'
  | 'formula-sheet'
  | 'cheat-sheet'
  | 'flashcard-notes'
  | 'mind-map-outline'
  | 'custom-prompt';

export interface NotesInputFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface NotesOptions {
  provider?: AIProvider;
  model?: string;
  noteType?: NoteType;
  language?: string;
  customPrompt?: string;
  pages?: string | number[];
  ranges?: string;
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

export interface NotesValidationResult {
  isValid: boolean;
  errors: string[];
  pageCount?: number;
}

export interface NotesResult {
  notes: string;
  noteType: NoteType;
  language: string;
  tokenUsage: AITokenUsage;
  processingTimeMs: number;
  provider: AIProvider;
  model: string;
  downloadUrl: string;
  downloadUrls: {
    txt: string;
    md: string;
    pdf: string;
  };
  downloadToken: string;
  jobId: string;
  fileId?: string;
  chunksProcessed: number;
  pageCount: number;
}
