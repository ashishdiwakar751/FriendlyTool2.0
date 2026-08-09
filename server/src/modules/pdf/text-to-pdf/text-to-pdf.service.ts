import crypto from 'crypto';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { ITextToPdfService, ITextToPdfRepository } from './text-to-pdf.interface.js';
import { textToPdfRepository } from './text-to-pdf.repository.js';
import { TextToPdfInputFile, TextToPdfOptions, TextToPdfResult } from './text-to-pdf.types.js';

export class TextToPdfService implements ITextToPdfService {
  private static instance: TextToPdfService;
  private readonly repository: ITextToPdfRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: ITextToPdfRepository) {
    this.repository = repository || textToPdfRepository;
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): TextToPdfService {
    if (!TextToPdfService.instance) {
      TextToPdfService.instance = new TextToPdfService();
    }
    return TextToPdfService.instance;
  }

  public async convertTextToPdf(
    rawFile?: Express.Multer.File | TextToPdfInputFile,
    options?: TextToPdfOptions
  ): Promise<TextToPdfResult> {
    const startTime = Date.now();

    let text = options?.textContent || '';
    if (rawFile && rawFile.buffer) {
      text = rawFile.buffer.toString('utf-8');
    }

    if (!text || text.trim().length === 0) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'No text content provided for PDF conversion.');
    }

    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

    const fontSize = options?.fontSize || 12;
    const margin = options?.margin || 50;
    const pageWidth = 612; // Letter
    const pageHeight = 792;
    const contentWidth = pageWidth - 2 * margin;
    const lineHeight = fontSize * 1.4;

    const rawLines = text.split(/\r?\n/);
    const wrappedLines: string[] = [];

    for (const line of rawLines) {
      if (line.trim().length === 0) {
        wrappedLines.push('');
        continue;
      }
      const words = line.split(' ');
      let currentLine = '';

      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const testWidth = font.widthOfTextAtSize(testLine, fontSize);

        if (testWidth <= contentWidth) {
          currentLine = testLine;
        } else {
          if (currentLine) wrappedLines.push(currentLine);
          currentLine = word;
        }
      }
      if (currentLine) wrappedLines.push(currentLine);
    }

    let currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
    let currentY = pageHeight - margin;

    for (const line of wrappedLines) {
      if (currentY - lineHeight < margin) {
        currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
        currentY = pageHeight - margin;
      }

      if (line.length > 0) {
        currentPage.drawText(line, {
          x: margin,
          y: currentY - fontSize,
          size: fontSize,
          font,
          color: rgb(0.1, 0.1, 0.1),
        });
      }
      currentY -= lineHeight;
    }

    const pdfBytes = await pdfDoc.save();
    const pdfBuffer = Buffer.from(pdfBytes);

    const baseName = (rawFile?.originalname || 'converted_text.txt').replace(/\.[^/.]+$/, '');
    const filename = options?.customFilename ? `${options.customFilename}.pdf` : `${baseName}.pdf`;

    const storageProvider = StorageFactory.getInstance().getProvider();
    const storageResult = await storageProvider.upload(pdfBuffer, filename, 'application/pdf');

    const fileHash = crypto.createHash('sha256').update(pdfBuffer).digest('hex');

    const fileDoc = await this.repository.createOutputFile({
      userId: options?.userId as any,
      originalName: filename,
      storedName: storageResult.storedName || filename,
      mimeType: 'application/pdf',
      size: pdfBuffer.length,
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
        toolName: 'Text to PDF',
        status: 'completed',
        processingTime: Date.now() - startTime,
      });
    }

    const jobDoc = await this.repository.createProcessingJob({
      userId: options?.userId as any,
      outputFileId: fileDoc._id as any,
      jobType: 'text-to-pdf',
      status: 'completed',
      progress: 100,
    });

    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: fileIdStr,
      filename,
      size: pdfBuffer.length,
      downloadUrl,
      downloadToken,
      pageCount: pdfDoc.getPageCount(),
      processingTimeMs: Date.now() - startTime,
    };
  }
}

export const textToPdfService = TextToPdfService.getInstance();
