import crypto from 'crypto';
import zlib from 'zlib';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { IPdfToZipService, IPdfToZipRepository } from './pdf-to-zip.interface.js';
import { pdfToZipRepository } from './pdf-to-zip.repository.js';
import { PdfToZipInputFile, PdfToZipOptions, PdfToZipResult } from './pdf-to-zip.types.js';

export class PdfToZipService implements IPdfToZipService {
  private static instance: PdfToZipService;
  private readonly repository: IPdfToZipRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IPdfToZipRepository) {
    this.repository = repository || pdfToZipRepository;
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): PdfToZipService {
    if (!PdfToZipService.instance) {
      PdfToZipService.instance = new PdfToZipService();
    }
    return PdfToZipService.instance;
  }

  public async bundlePdfsToZip(
    rawFiles: (Express.Multer.File | PdfToZipInputFile)[],
    options?: PdfToZipOptions
  ): Promise<PdfToZipResult> {
    const startTime = Date.now();

    if (!rawFiles || !Array.isArray(rawFiles) || rawFiles.length === 0) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'No PDF files provided for ZIP archiving.');
    }

    const zipFiles: { name: string; content: Buffer }[] = rawFiles.map((f, i) => ({
      name: f.originalname || `document_${i + 1}.pdf`,
      content: f.buffer,
    }));

    const zipBuffer = this.createZipArchive(zipFiles);
    const filename = options?.customFilename ? `${options.customFilename}.zip` : `pdf_archive_${Date.now()}.zip`;

    const storageProvider = StorageFactory.getInstance().getProvider();
    const storageResult = await storageProvider.upload(zipBuffer, filename, 'application/zip');

    const fileHash = crypto.createHash('sha256').update(zipBuffer).digest('hex');

    const fileDoc = await this.repository.createOutputFile({
      userId: options?.userId as any,
      originalName: filename,
      storedName: storageResult.storedName || filename,
      mimeType: 'application/zip',
      size: zipBuffer.length,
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
        toolName: 'PDF to ZIP',
        status: 'completed',
        processingTime: Date.now() - startTime,
      });
    }

    const jobDoc = await this.repository.createProcessingJob({
      userId: options?.userId as any,
      outputFileId: fileDoc._id as any,
      jobType: 'pdf-to-zip',
      status: 'completed',
      progress: 100,
    });

    return {
      jobId: (jobDoc._id as unknown as string).toString(),
      fileId: fileIdStr,
      filename,
      size: zipBuffer.length,
      downloadUrl,
      downloadToken,
      fileCount: rawFiles.length,
      processingTimeMs: Date.now() - startTime,
    };
  }

  private createZipArchive(files: { name: string; content: Buffer }[]): Buffer {
    const parts: Buffer[] = [];
    const cdHeaders: Buffer[] = [];
    let offset = 0;

    for (const file of files) {
      const nameBuf = Buffer.from(file.name, 'utf-8');
      const compressed = zlib.deflateRawSync(file.content);
      const crc = this.crc32(file.content);

      const localHeader = Buffer.alloc(30 + nameBuf.length);
      localHeader.writeUInt32LE(0x04034b50, 0);
      localHeader.writeUInt16LE(20, 4);
      localHeader.writeUInt16LE(0, 6);
      localHeader.writeUInt16LE(8, 8);
      localHeader.writeUInt16LE(0, 10);
      localHeader.writeUInt16LE(0, 12);
      localHeader.writeUInt32LE(crc, 14);
      localHeader.writeUInt32LE(compressed.length, 18);
      localHeader.writeUInt32LE(file.content.length, 22);
      localHeader.writeUInt16LE(nameBuf.length, 26);
      localHeader.writeUInt16LE(0, 28);
      nameBuf.copy(localHeader, 30);

      parts.push(localHeader);
      parts.push(compressed);

      const cdHeader = Buffer.alloc(46 + nameBuf.length);
      cdHeader.writeUInt32LE(0x02014b50, 0);
      cdHeader.writeUInt16LE(20, 4);
      cdHeader.writeUInt16LE(20, 6);
      cdHeader.writeUInt16LE(0, 8);
      cdHeader.writeUInt16LE(8, 10);
      cdHeader.writeUInt16LE(0, 12);
      cdHeader.writeUInt16LE(0, 14);
      cdHeader.writeUInt32LE(crc, 16);
      cdHeader.writeUInt32LE(compressed.length, 20);
      cdHeader.writeUInt32LE(file.content.length, 24);
      cdHeader.writeUInt16LE(nameBuf.length, 28);
      cdHeader.writeUInt16LE(0, 30);
      cdHeader.writeUInt16LE(0, 32);
      cdHeader.writeUInt16LE(0, 34);
      cdHeader.writeUInt16LE(0, 36);
      cdHeader.writeUInt32LE(0, 38);
      cdHeader.writeUInt32LE(offset, 42);
      nameBuf.copy(cdHeader, 46);

      cdHeaders.push(cdHeader);
      offset += localHeader.length + compressed.length;
    }

    const cdStartOffset = offset;
    let cdSize = 0;
    for (const cdh of cdHeaders) {
      parts.push(cdh);
      cdSize += cdh.length;
    }

    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(files.length, 8);
    eocd.writeUInt16LE(files.length, 10);
    eocd.writeUInt32LE(cdSize, 12);
    eocd.writeUInt32LE(cdStartOffset, 16);
    eocd.writeUInt16LE(0, 20);

    parts.push(eocd);
    return Buffer.concat(parts);
  }

  private crc32(buf: Buffer): number {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      const byte = buf[i];
      crc ^= byte;
      for (let j = 0; j < 8; j++) {
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  }
}

export const pdfToZipService = PdfToZipService.getInstance();
