import crypto from 'crypto';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { IHtmlToPdfService, IHtmlToPdfRepository } from './html-to-pdf.interface.js';
import { htmlToPdfRepository } from './html-to-pdf.repository.js';
import { HtmlToPdfInputFile, HtmlToPdfOptions, HtmlToPdfResult } from './html-to-pdf.types.js';

export class HtmlToPdfService implements IHtmlToPdfService {
  private static instance: HtmlToPdfService;
  private readonly repository: IHtmlToPdfRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IHtmlToPdfRepository) {
    this.repository = repository || htmlToPdfRepository;
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): HtmlToPdfService {
    if (!HtmlToPdfService.instance) {
      HtmlToPdfService.instance = new HtmlToPdfService();
    }
    return HtmlToPdfService.instance;
  }

  public async convertHtmlToPdf(
    rawFile?: Express.Multer.File | HtmlToPdfInputFile,
    options?: HtmlToPdfOptions
  ): Promise<HtmlToPdfResult> {
    const startTime = Date.now();

    let html = options?.htmlContent || '';
    if (rawFile && rawFile.buffer) {
      html = rawFile.buffer.toString('utf-8');
    }

    if (!html || html.trim().length === 0) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'No HTML content provided for PDF conversion.');
    }

    const plainLines = this.stripHtmlToTextLines(html);

    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const margin = 50;
    const pageWidth = 612;
    const pageHeight = 792;
    const contentWidth = pageWidth - 2 * margin;

    let currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
    let currentY = pageHeight - margin;

    for (const item of plainLines) {
      const isHeader = item.isHeading;
      const fontSize = isHeader ? 16 : 11;
      const lineHeight = fontSize * 1.4;
      const activeFont = isHeader ? fontBold : font;

      const words = item.text.split(' ');
      let currentLine = '';

      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const testWidth = activeFont.widthOfTextAtSize(testLine, fontSize);

        if (testWidth <= contentWidth) {
          currentLine = testLine;
        } else {
          if (currentLine) {
            if (currentY - lineHeight < margin) {
              currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
              currentY = pageHeight - margin;
            }
            currentPage.drawText(currentLine, {
              x: margin,
              y: currentY - fontSize,
              size: fontSize,
              font: activeFont,
              color: isHeader ? rgb(0.1, 0.2, 0.4) : rgb(0.15, 0.15, 0.15),
            });
            currentY -= lineHeight;
          }
          currentLine = word;
        }
      }

      if (currentLine) {
        if (currentY - lineHeight < margin) {
          currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
          currentY = pageHeight - margin;
        }
        currentPage.drawText(currentLine, {
          x: margin,
          y: currentY - fontSize,
          size: fontSize,
          font: activeFont,
          color: isHeader ? rgb(0.1, 0.2, 0.4) : rgb(0.15, 0.15, 0.15),
        });
        currentY -= lineHeight + (isHeader ? 6 : 2);
      }
    }

    const pdfBytes = await pdfDoc.save();
    const pdfBuffer = Buffer.from(pdfBytes);

    const baseName = (rawFile?.originalname || 'page.html').replace(/\.[^/.]+$/, '');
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
        toolName: 'HTML to PDF',
        status: 'completed',
        processingTime: Date.now() - startTime,
      });
    }

    const jobDoc = await this.repository.createProcessingJob({
      userId: options?.userId as any,
      outputFileId: fileDoc._id as any,
      jobType: 'html-to-pdf',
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

  private stripHtmlToTextLines(html: string): Array<{ text: string; isHeading: boolean }> {
    const results: Array<{ text: string; isHeading: boolean }> = [];
    const cleanHtml = html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '');

    const tagRegex = /<(h[1-6]|p|div|li)[^>]*>([\s\S]*?)<\/\1>/gi;
    let match;

    while ((match = tagRegex.exec(cleanHtml)) !== null) {
      const tagName = match[1].toLowerCase();
      const rawContent = match[2];
      const textOnly = rawContent.replace(/<[^>]+>/g, '').trim();

      if (textOnly.length > 0) {
        results.push({
          text: textOnly,
          isHeading: tagName.startsWith('h'),
        });
      }
    }

    if (results.length === 0) {
      const textOnly = cleanHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (textOnly.length > 0) {
        results.push({ text: textOnly, isHeading: false });
      }
    }

    return results;
  }
}

export const htmlToPdfService = HtmlToPdfService.getInstance();
