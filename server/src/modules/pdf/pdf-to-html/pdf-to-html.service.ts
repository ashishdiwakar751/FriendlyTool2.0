import crypto from 'crypto';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { PDFService } from '../service/pdf.service.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { IPdfToHtmlService, IPdfToHtmlRepository } from './pdf-to-html.interface.js';
import { pdfToHtmlRepository } from './pdf-to-html.repository.js';
import { PdfToHtmlInputFile, PdfToHtmlOptions, PdfToHtmlResult } from './pdf-to-html.types.js';

export class PdfToHtmlService implements IPdfToHtmlService {
  private static instance: PdfToHtmlService;
  private readonly pdfService: PDFService;
  private readonly repository: IPdfToHtmlRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IPdfToHtmlRepository) {
    this.repository = repository || pdfToHtmlRepository;
    this.pdfService = PDFService.getInstance();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): PdfToHtmlService {
    if (!PdfToHtmlService.instance) {
      PdfToHtmlService.instance = new PdfToHtmlService();
    }
    return PdfToHtmlService.instance;
  }

  public async convertPdfToHtml(
    rawFile: Express.Multer.File | PdfToHtmlInputFile,
    options?: PdfToHtmlOptions
  ): Promise<PdfToHtmlResult> {
    const startTime = Date.now();

    if (!rawFile || !rawFile.buffer || rawFile.buffer.length === 0) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'No PDF file provided for HTML conversion.');
    }

    const metadata = await this.pdfService.extractMetadata(rawFile.buffer).catch(() => ({ pageCount: 1 }));

    const rawText = this.parseTextFromPdfBuffer(rawFile.buffer);
    const htmlContent = this.generateHtmlFromText(rawText, rawFile.originalname || 'Document');
    const htmlBuffer = Buffer.from(htmlContent, 'utf-8');

    const baseName = (rawFile.originalname || 'document.pdf').replace(/\.[^/.]+$/, '');
    const filename = options?.customFilename ? `${options.customFilename}.html` : `${baseName}_converted.html`;

    const storageProvider = StorageFactory.getInstance().getProvider();
    const storageResult = await storageProvider.upload(htmlBuffer, filename, 'text/html');

    const fileHash = crypto.createHash('sha256').update(htmlBuffer).digest('hex');

    const fileDoc = await this.repository.createOutputFile({
      userId: options?.userId as any,
      originalName: filename,
      storedName: storageResult.storedName || filename,
      mimeType: 'text/html',
      size: htmlBuffer.length,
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
        toolName: 'PDF to HTML',
        status: 'completed',
        processingTime: Date.now() - startTime,
      });
    }

    const jobDoc = await this.repository.createProcessingJob({
      userId: options?.userId as any,
      outputFileId: fileDoc._id as any,
      jobType: 'pdf-to-html',
      status: 'completed',
      progress: 100,
    });

    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: fileIdStr,
      filename,
      size: htmlBuffer.length,
      htmlContent,
      downloadUrl,
      downloadToken,
      pageCount: metadata.pageCount || 1,
      processingTimeMs: Date.now() - startTime,
    };
  }

  private parseTextFromPdfBuffer(buffer: Buffer): string {
    const raw = buffer.toString('binary');
    const textLines: string[] = [];

    const tjMatches = raw.match(/\(([^)]+)\)\s*Tj/g);
    if (tjMatches) {
      for (const m of tjMatches) {
        const text = m.replace(/\)\s*Tj$/, '').replace(/^\(/, '');
        if (text.trim().length > 0) textLines.push(text);
      }
    }

    if (textLines.length > 0) return textLines.join('\n');

    const parenMatches = raw.match(/\(([^)]+)\)/g);
    if (parenMatches) {
      const clean = parenMatches
        .map((s) => s.slice(1, -1))
        .filter((s) => s.length > 2 && !s.startsWith('/') && !s.includes('Font') && !s.includes('Type'));
      if (clean.length > 0) return clean.join('\n');
    }

    return 'Extracted Document Content';
  }

  private generateHtmlFromText(text: string, title: string): string {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

    let bodyHtml = '';
    for (const line of lines) {
      const escaped = line
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

      if (line.length < 50 && /^[A-Z0-9\s:-]+$/.test(line)) {
        bodyHtml += `    <h2>${escaped}</h2>\n`;
      } else {
        bodyHtml += `    <p>${escaped}</p>\n`;
      }
    }

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; max-width: 800px; margin: 40px auto; padding: 0 20px; color: #1e293b; background: #f8fafc; }
    h1 { color: #0f172a; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; }
    h2 { color: #334155; margin-top: 24px; }
    p { background: #ffffff; padding: 14px 18px; border-radius: 8px; border: 1px solid #e2e8f0; box-shadow: 0 1px 2px rgba(0,0,0,0.05); }
  </style>
</head>
<body>
  <h1>${title}</h1>
${bodyHtml}
</body>
</html>`;
  }
}

export const pdfToHtmlService = PdfToHtmlService.getInstance();
