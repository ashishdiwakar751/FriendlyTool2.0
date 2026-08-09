/**
 * PDF Metadata Extractor Utility
 * Implementation of IPDFMetadataExtractor for PDF attributes extraction.
 */

import fs from 'fs';
import { IPDFMetadataExtractor } from '../interfaces/pdf.interface.js';
import { PDFMetadata } from '../types/pdf.types.js';

export class PDFMetadataUtil implements IPDFMetadataExtractor {
  /**
   * Extract metadata from PDF buffer or file path
   */
  public async extract(input: string | Buffer): Promise<PDFMetadata> {
    const rawBuffer = this.readSampleBuffer(input, 65536);
    const textContent = rawBuffer ? rawBuffer.toString('binary') : '';

    const title = this.extractRegexField(textContent, /\/Title\s*\(([^)]+)\)/i);
    const author = this.extractRegexField(textContent, /\/Author\s*\(([^)]+)\)/i);
    const creator = this.extractRegexField(textContent, /\/Creator\s*\(([^)]+)\)/i);
    const producer = this.extractRegexField(textContent, /\/Producer\s*\(([^)]+)\)/i);
    const subject = this.extractRegexField(textContent, /\/Subject\s*\(([^)]+)\)/i);

    const creationDate = this.parsePdfDate(
      this.extractRegexField(textContent, /\/CreationDate\s*\(D:([^)]+)\)/i),
    );
    const modificationDate = this.parsePdfDate(
      this.extractRegexField(textContent, /\/ModDate\s*\(D:([^)]+)\)/i),
    );

    const pdfVersion = this.extractPdfVersion(textContent);
    const isEncrypted = textContent.includes('/Encrypt');
    const pageCount = this.estimatePageCount(textContent);

    return {
      title,
      author,
      subject,
      creator,
      producer,
      creationDate,
      modificationDate,
      pageCount,
      pageSize: { width: 612, height: 792, unit: 'pt', formatName: 'Letter' },
      pdfVersion,
      isEncrypted,
      isLinearized: textContent.includes('/Linearized'),
    };
  }

  private extractRegexField(content: string, regex: RegExp): string | undefined {
    const match = regex.exec(content);
    return match ? match[1].trim() : undefined;
  }

  private parsePdfDate(dateStr?: string): Date | undefined {
    if (!dateStr) return undefined;
    try {
      const year = parseInt(dateStr.substring(0, 4), 10);
      const month = parseInt(dateStr.substring(4, 6), 10) - 1 || 0;
      const day = parseInt(dateStr.substring(6, 8), 10) || 1;
      return new Date(Date.UTC(year, month, day));
    } catch {
      return undefined;
    }
  }

  private extractPdfVersion(content: string): string {
    const match = /%PDF-(\d\.\d)/.exec(content);
    return match ? match[1] : '1.7';
  }

  private estimatePageCount(content: string): number {
    const matches = content.match(/\/Type\s*\/Page\b/g);
    if (matches && matches.length > 0) {
      return matches.length;
    }
    const countMatch = /\/Count\s+(\d+)/.exec(content);
    if (countMatch) {
      return parseInt(countMatch[1], 10);
    }
    return 1;
  }

  private readSampleBuffer(input: string | Buffer, maxBytes: number): Buffer | null {
    if (Buffer.isBuffer(input)) {
      return input;
    }
    if (typeof input === 'string' && fs.existsSync(input)) {
      const stats = fs.statSync(input);
      const readSize = Math.min(stats.size, maxBytes);
      const fd = fs.openSync(input, 'r');
      const buf = Buffer.alloc(readSize);
      fs.readSync(fd, buf, 0, readSize, 0);
      fs.closeSync(fd);
      return buf;
    }
    return null;
  }
}
