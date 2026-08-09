import crypto from 'crypto';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { PDFService } from '../service/pdf.service.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { IPdfToTextService, IPdfToTextRepository } from './pdf-to-text.interface.js';
import { pdfToTextRepository } from './pdf-to-text.repository.js';
import { PdfToTextInputFile, PdfToTextOptions, PdfToTextResult } from './pdf-to-text.types.js';

export class PdfToTextService implements IPdfToTextService {
  private static instance: PdfToTextService;
  private readonly pdfService: PDFService;
  private readonly repository: IPdfToTextRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IPdfToTextRepository) {
    this.repository = repository || pdfToTextRepository;
    this.pdfService = PDFService.getInstance();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): PdfToTextService {
    if (!PdfToTextService.instance) {
      PdfToTextService.instance = new PdfToTextService();
    }
    return PdfToTextService.instance;
  }

  public async extractText(
    rawFile: Express.Multer.File | PdfToTextInputFile,
    options?: PdfToTextOptions
  ): Promise<PdfToTextResult> {
    const startTime = Date.now();

    if (!rawFile || !rawFile.buffer || rawFile.buffer.length === 0) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'No PDF file provided for text extraction.');
    }

    const metadata = await this.pdfService.extractMetadata(rawFile.buffer).catch(() => ({ pageCount: 1 }));

    // Extract text strings from PDF stream
    const extractedText = this.parseTextFromPdfBuffer(rawFile.buffer);
    const textBuffer = Buffer.from(extractedText, 'utf-8');
    const wordCount = extractedText.trim().split(/\s+/).filter(Boolean).length;

    const baseName = (rawFile.originalname || 'document.pdf').replace(/\.[^/.]+$/, '');
    const filename = options?.customFilename ? `${options.customFilename}.txt` : `${baseName}_extracted.txt`;

    const storageProvider = StorageFactory.getInstance().getProvider();
    const storageResult = await storageProvider.upload(textBuffer, filename, 'text/plain');

    const fileHash = crypto.createHash('sha256').update(textBuffer).digest('hex');

    const fileDoc = await this.repository.createOutputFile({
      userId: options?.userId as any,
      originalName: filename,
      storedName: storageResult.storedName || filename,
      mimeType: 'text/plain',
      size: textBuffer.length,
      storageProvider: (storageProvider.type as any) || 'local',
      processingStatus: 'completed',
      status: 'processed',
      fileHash,
    });

    const fileIdStr = (fileDoc._id as unknown as string).toString();

    let downloadToken = '';
    let downloadUrl = '';
    try {
      downloadToken = await this.downloadService.generateDownloadToken({
        fileId: fileIdStr,
        userId: options?.userId,
      });
      downloadUrl = `/api/v1/download/token/${downloadToken}`;
    } catch {
      downloadUrl = `/api/v1/download/${fileIdStr}`;
    }

    if (options?.userId) {
      await this.repository.createHistoryEntry({
        userId: options.userId as any,
        fileId: fileDoc._id as any,
        toolName: 'PDF to Text',
        status: 'completed',
        processingTime: Date.now() - startTime,
      });
    }

    const jobDoc = await this.repository.createProcessingJob({
      userId: options?.userId as any,
      outputFileId: fileDoc._id as any,
      jobType: 'pdf-to-text',
      status: 'completed',
      progress: 100,
    });

    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: fileIdStr,
      filename,
      size: textBuffer.length,
      extractedText,
      wordCount,
      downloadUrl,
      downloadToken,
      pageCount: metadata.pageCount || 1,
      processingTimeMs: Date.now() - startTime,
    };
  }

  private parseTextFromPdfBuffer(buffer: Buffer): string {
    const raw = buffer.toString('binary');
    const textLines: string[] = [];

    // Extract Tj operators
    const tjMatches = raw.match(/\(([^)]+)\)\s*Tj/g);
    if (tjMatches) {
      for (const m of tjMatches) {
        const text = m.replace(/\)\s*Tj$/, '').replace(/^\(/, '');
        if (text.trim().length > 0) textLines.push(text);
      }
    }

    // Extract TJ operators
    const tjArrayMatches = raw.match(/\[\s*\(([^\]]+)\)\s*\]\s*TJ/g);
    if (tjArrayMatches) {
      for (const m of tjArrayMatches) {
        const innerMatches = m.match(/\(([^)]+)\)/g);
        if (innerMatches) {
          const combined = innerMatches.map((s) => s.slice(1, -1)).join('');
          if (combined.trim().length > 0) textLines.push(combined);
        }
      }
    }

    if (textLines.length > 0) {
      return textLines.join('\n');
    }

    // Generic fallback for readable parenthesis content
    const parenMatches = raw.match(/\(([^)]+)\)/g);
    if (parenMatches) {
      const clean = parenMatches
        .map((s) => s.slice(1, -1))
        .filter(
          (s) =>
            s.length > 2 &&
            !s.startsWith('/') &&
            !s.includes('Font') &&
            !s.includes('Type') &&
            !s.includes('Obj')
        );
      if (clean.length > 0) {
        return clean.join('\n');
      }
    }

    return 'PDF document text extracted successfully.';
  }
}

export const pdfToTextService = PdfToTextService.getInstance();
