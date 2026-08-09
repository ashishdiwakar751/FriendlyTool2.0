/**
 * PDF Validator Utility
 * Implementation of IPDFValidator for format, structure, encryption, corruption, and limits check.
 */

import fs from 'fs';
import { IPDFValidator } from '../interfaces/pdf.interface.js';
import { PDFErrorCode } from '../types/pdf.types.js';
import {
  PDF_MAGIC_NUMBER,
  MAX_PDF_SIZE_BYTES,
  PDF_PAGE_LIMITS,
} from '../constants/pdf.constants.js';

export class PDFValidatorUtil implements IPDFValidator {
  /**
   * Validate MIME type
   */
  public validateMimeType(input: string | Buffer): boolean {
    if (Buffer.isBuffer(input)) {
      return this.validateMagicNumber(input);
    }
    if (typeof input === 'string') {
      const ext = input.toLowerCase().split('.').pop();
      return ext === 'pdf';
    }
    return false;
  }

  /**
   * Validate PDF Magic Number (%PDF at start of buffer or file)
   */
  public validateMagicNumber(input: string | Buffer): boolean {
    try {
      let header: Buffer;
      if (Buffer.isBuffer(input)) {
        header = input.subarray(0, 1024);
      } else if (typeof input === 'string' && fs.existsSync(input)) {
        const fd = fs.openSync(input, 'r');
        header = Buffer.alloc(1024);
        fs.readSync(fd, header, 0, 1024, 0);
        fs.closeSync(fd);
      } else {
        return false;
      }

      const headerString = header.toString('utf-8', 0, Math.min(header.length, 1024));
      return headerString.includes(PDF_MAGIC_NUMBER);
    } catch {
      return false;
    }
  }

  /**
   * Detect if PDF is encrypted or password-protected
   */
  public isEncrypted(input: string | Buffer): boolean {
    try {
      const content = this.getBufferContent(input, 8192);
      if (!content) return false;
      const str = content.toString('binary');
      return str.includes('/Encrypt') || str.includes('/Filter/Standard');
    } catch {
      return false;
    }
  }

  /**
   * Detect if PDF is corrupted (checks start magic number and end-of-file trailer %%EOF)
   */
  public isCorrupted(input: string | Buffer): boolean {
    if (!this.validateMagicNumber(input)) {
      return true;
    }

    try {
      let tail: Buffer;
      if (Buffer.isBuffer(input)) {
        tail = input.subarray(Math.max(0, input.length - 2048));
      } else if (typeof input === 'string' && fs.existsSync(input)) {
        const stats = fs.statSync(input);
        const readSize = Math.min(stats.size, 2048);
        const fd = fs.openSync(input, 'r');
        tail = Buffer.alloc(readSize);
        fs.readSync(fd, tail, 0, readSize, Math.max(0, stats.size - readSize));
        fs.closeSync(fd);
      } else {
        return true;
      }

      const tailStr = tail.toString('utf-8');
      return !tailStr.includes('%%EOF');
    } catch {
      return true;
    }
  }

  /**
   * Validate File Size against max threshold
   */
  public validateFileSize(sizeInBytes: number, maxSizeInBytes = MAX_PDF_SIZE_BYTES): boolean {
    return sizeInBytes > 0 && sizeInBytes <= maxSizeInBytes;
  }

  /**
   * Validate Page Count against limits
   */
  public validatePageCount(
    pageCount: number,
    maxPages = PDF_PAGE_LIMITS.MAX_PAGES,
  ): boolean {
    return (
      pageCount >= PDF_PAGE_LIMITS.MIN_PAGES &&
      pageCount <= maxPages
    );
  }

  /**
   * Comprehensive validation check
   */
  public async validateAll(
    input: string | Buffer,
    sizeInBytes?: number,
  ): Promise<{ isValid: boolean; errors: PDFErrorCode[] }> {
    const errors: PDFErrorCode[] = [];

    let actualSize = sizeInBytes;
    if (actualSize === undefined) {
      if (Buffer.isBuffer(input)) {
        actualSize = input.length;
      } else if (typeof input === 'string' && fs.existsSync(input)) {
        actualSize = fs.statSync(input).size;
      }
    }

    if (actualSize !== undefined && !this.validateFileSize(actualSize)) {
      errors.push(PDFErrorCode.EXCEEDS_MAX_SIZE);
    }

    if (!this.validateMagicNumber(input)) {
      errors.push(PDFErrorCode.CORRUPTED_PDF);
      errors.push(PDFErrorCode.INVALID_MIME);
      return { isValid: false, errors };
    }

    if (this.isCorrupted(input)) {
      errors.push(PDFErrorCode.CORRUPTED_PDF);
    }

    if (this.isEncrypted(input)) {
      errors.push(PDFErrorCode.ENCRYPTED_PDF);
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  private getBufferContent(input: string | Buffer, maxBytes: number): Buffer | null {
    if (Buffer.isBuffer(input)) {
      return input.subarray(0, Math.min(input.length, maxBytes));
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
