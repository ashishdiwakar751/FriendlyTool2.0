/**
 * PDF Utility Helpers
 * Pure utility functions for UUID generation, Buffer parsing, page range parsing, safe filenames, memory estimation, and naming.
 */

import crypto from 'crypto';
import path from 'path';

export class PDFUtil {
  /**
   * Generate unique identifier for PDF tasks/documents
   */
  public static generateUUID(): string {
    return crypto.randomUUID();
  }

  /**
   * Check if input is a valid Buffer
   */
  public static isBuffer(input: unknown): input is Buffer {
    return Buffer.isBuffer(input);
  }

  /**
   * Safely read header bytes from Buffer or File path
   */
  public static readHeader(input: string | Buffer, bytesToRead = 1024): Buffer {
    if (Buffer.isBuffer(input)) {
      return input.subarray(0, Math.min(input.length, bytesToRead));
    }
    return Buffer.alloc(0);
  }

  /**
   * Parse page range strings such as "1-5, 8, 11-13" into sorted unique 1-indexed page array
   */
  public static parsePageRanges(rangeStr: string, totalPages: number): number[] {
    if (!rangeStr || !rangeStr.trim()) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const pagesSet = new Set<number>();
    const parts = rangeStr.split(',').map((p) => p.trim());

    for (const part of parts) {
      if (!part) continue;

      if (part.includes('-')) {
        const [startStr, endStr] = part.split('-').map((s) => s.trim());
        const start = parseInt(startStr, 10);
        const end = parseInt(endStr, 10);

        if (!isNaN(start) && !isNaN(end) && start <= end) {
          const clampedStart = Math.max(1, start);
          const clampedEnd = Math.min(totalPages, end);
          for (let p = clampedStart; p <= clampedEnd; p++) {
            pagesSet.add(p);
          }
        }
      } else {
        const pageNum = parseInt(part, 10);
        if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
          pagesSet.add(pageNum);
        }
      }
    }

    return Array.from(pagesSet).sort((a, b) => a - b);
  }

  /**
   * Sanitize filename to prevent directory traversal and invalid filesystem characters
   */
  public static sanitizeFilename(filename: string): string {
    const basename = path.basename(filename);
    return basename.replace(/[^a-zA-Z0-9_.\-]/g, '_');
  }

  /**
   * Generate a unique, timestamped safe PDF filename
   */
  public static generateSafePdfName(prefix = 'pdf'): string {
    const timestamp = Date.now();
    const randomHex = crypto.randomBytes(4).toString('hex');
    return `${prefix}_${timestamp}_${randomHex}.pdf`;
  }

  /**
   * Format document output name based on original name and operation
   */
  public static formatDocumentName(originalName: string, operation: string): string {
    const ext = path.extname(originalName) || '.pdf';
    const nameWithoutExt = path.basename(originalName, ext);
    const sanitizedOp = operation.toLowerCase().replace(/[^a-z0-9]/g, '_');
    return `${nameWithoutExt}_${sanitizedOp}${ext}`;
  }

  /**
   * Estimate memory consumption in MB based on page count and avg page size
   */
  public static estimatePdfMemory(pageCount: number, avgPageSizeKb = 150): number {
    const totalKb = pageCount * avgPageSizeKb;
    const estimatedWorkingMb = (totalKb / 1024) * 3.5;
    return Math.ceil(Math.max(10, estimatedWorkingMb));
  }
}
