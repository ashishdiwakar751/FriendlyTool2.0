/**
 * PDF to Excel (XLSX) Converter Tool - Service
 * Business logic ONLY.
 * Reuses existing PDF Foundation, Storage Engine, Metadata Engine, Execution Engine, History Engine, Download Engine, Upload Engine, File Validator.
 * Do NOT duplicate existing logic.
 */

import crypto from 'crypto';
import zlib from 'zlib';
import { HTTP_STATUS } from '../../../constants/httpStatusCodes.js';
import { ApiError } from '../../../utils/ApiError.js';
import { PDFService } from '../service/pdf.service.js';
import { PDFValidatorUtil } from '../utils/pdf-validator.util.js';
import { StorageFactory } from '../../file/storage/storage.factory.js';
import { DownloadService } from '../../execution/download/download.service.js';
import { calculateSha256 } from '../../file/metadata/metadata.util.js';
import { IPdfToExcelService, IPdfToExcelRepository } from './pdf-to-excel.interface.js';
import { pdfToExcelRepository } from './pdf-to-excel.repository.js';
import {
  PdfToExcelInputFile,
  PdfToExcelOptions,
  PdfToExcelResult,
  GeneratedWorkbookMetadata,
  DownloadInfo,
  PdfToExcelValidationResult,
  PdfToExcelMode,
  PageRangeSpec,
  ExtractedPageData,
  ExtractedTable,
  ExtractedRow,
  ExtractedCell,
  CellValueType,
} from './pdf-to-excel.types.js';

interface ZipFileEntry {
  path: string;
  content: Buffer;
}

export class PdfToExcelService implements IPdfToExcelService {
  private static instance: PdfToExcelService;
  private readonly pdfService: PDFService;
  private readonly pdfValidator: PDFValidatorUtil;
  private readonly repository: IPdfToExcelRepository;
  private readonly downloadService: DownloadService;

  constructor(repository?: IPdfToExcelRepository) {
    this.repository = repository || pdfToExcelRepository;
    this.pdfService = PDFService.getInstance();
    this.pdfValidator = new PDFValidatorUtil();
    this.downloadService = DownloadService.getInstance();
  }

  public static getInstance(): PdfToExcelService {
    if (!PdfToExcelService.instance) {
      PdfToExcelService.instance = new PdfToExcelService();
    }
    return PdfToExcelService.instance;
  }

  /**
   * Validate PDF input file, limits, page selection, corruption, and encryption checks
   */
  public async validateInputs(
    file: PdfToExcelInputFile,
    options: PdfToExcelOptions
  ): Promise<PdfToExcelValidationResult> {
    const errors: string[] = [];

    // 1. Validate file presence
    if (!file || !file.buffer || file.buffer.length === 0) {
      errors.push('No PDF file provided for Excel conversion.');
      return { isValid: false, errors };
    }

    // 2. Validate max file size (100MB limit)
    const MAX_SIZE_BYTES = 100 * 1024 * 1024;
    const fileSize = file.size || file.buffer.length;
    if (fileSize > MAX_SIZE_BYTES) {
      errors.push(
        `File size exceeds maximum allowed limit of 100MB (actual: ${(fileSize / (1024 * 1024)).toFixed(2)}MB).`
      );
    }

    // 3. Validate MIME type & file extension (Only application/pdf)
    const isPdfMime =
      file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdfMime) {
      errors.push(`"${file.originalname}" is not a valid PDF file (unsupported format: ${file.mimetype}).`);
      return { isValid: false, errors };
    }

    // 4. Reject Corrupted PDF
    if (this.pdfValidator.isCorrupted(file.buffer)) {
      errors.push(`"${file.originalname}" is corrupted or has an invalid PDF structure.`);
      return { isValid: false, errors };
    }

    // 5. Reject Encrypted / Password-Protected PDF
    if (this.pdfValidator.isEncrypted(file.buffer)) {
      errors.push(`"${file.originalname}" is password-protected or encrypted. Password-protected documents cannot be converted.`);
      return { isValid: false, errors };
    }

    // Load PDF Metadata to get total page count
    let totalPdfPages = 0;
    try {
      const pdfDoc = await this.pdfService.loadDocument(file.buffer);
      totalPdfPages = pdfDoc.pages.length;
    } catch (err: any) {
      errors.push(`Failed to read PDF document metadata: ${err.message || 'Invalid PDF structure'}.`);
      return { isValid: false, errors };
    }

    // 6. Validate Max Page Limit (1000 Pages)
    if (totalPdfPages > 1000) {
      errors.push(`PDF document contains ${totalPdfPages} pages, exceeding maximum limit of 1000 pages.`);
      return { isValid: false, errors };
    }

    // 7. Resolve & Validate Requested Pages & Ranges
    const mode: PdfToExcelMode = options.mode || 'entire';
    let targetPages: number[] = [];

    try {
      targetPages = this.resolveTargetPages(
        mode,
        totalPdfPages,
        options.pages,
        options.ranges
      );
    } catch (err: any) {
      errors.push(err.message || 'Invalid page selection parameters.');
      return { isValid: false, errors };
    }

    if (targetPages.length === 0) {
      errors.push('No valid pages selected for Excel extraction.');
      return { isValid: false, errors };
    }

    // Check for pages outside document boundaries
    const invalidPages = targetPages.filter((p) => p < 1 || p > totalPdfPages);
    if (invalidPages.length > 0) {
      errors.push(
        `Requested page(s) ${invalidPages.join(', ')} fall outside valid document range (1-${totalPdfPages}).`
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
      totalPdfPages,
      targetPages,
      normalizedMode: mode,
    };
  }

  /**
   * Convert PDF document tables into Excel (XLSX) workbook
   */
  public async convertPdfToExcel(
    rawFile: Express.Multer.File | PdfToExcelInputFile,
    options: PdfToExcelOptions = {}
  ): Promise<PdfToExcelResult> {
    const startTime = Date.now();

    const inputFile: PdfToExcelInputFile = {
      originalname: rawFile.originalname || 'document.pdf',
      buffer: rawFile.buffer,
      mimetype: rawFile.mimetype || 'application/pdf',
      size: rawFile.size || rawFile.buffer.length,
    };

    // Perform strict input validation
    const validation = await this.validateInputs(inputFile, options);
    if (!validation.isValid) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Validation failed: ${validation.errors.join(' ')}`
      );
    }

    const targetPages = validation.targetPages!;

    // Parse PDF structure and extract tables per page
    const extractedPages = this.extractTablesFromPdf(inputFile.buffer, targetPages);

    // Calculate metadata statistics across extracted tables
    let totalRowsExtracted = 0;
    let totalColumnsExtracted = 0;
    let totalCellsExtracted = 0;
    let numericCellsCount = 0;
    let dateCellsCount = 0;
    let currencyCellsCount = 0;
    let textCellsCount = 0;

    for (const pageData of extractedPages) {
      for (const table of pageData.tables) {
        totalRowsExtracted += table.rows.length;
        totalColumnsExtracted = Math.max(totalColumnsExtracted, table.maxColumns);
        for (const row of table.rows) {
          for (const cell of row.cells) {
            totalCellsExtracted++;
            if (cell.type === 'numeric') numericCellsCount++;
            else if (cell.type === 'date') dateCellsCount++;
            else if (cell.type === 'currency') currencyCellsCount++;
            else textCellsCount++;
          }
        }
      }
    }

    // Generate OpenXML XLSX Workbook Buffer
    const xlsxBuffer = this.generateXlsxWorkbook(extractedPages, inputFile.originalname);
    const sha256 = calculateSha256(xlsxBuffer);

    // Generate Safe Output Filename
    const originalStem = inputFile.originalname.replace(/\.[^/.]+$/, '');
    const safeStem = originalStem.replace(/[^a-zA-Z0-9_-]/g, '_');
    const xlsxFilename = options.customFilename
      ? (options.customFilename.endsWith('.xlsx') ? options.customFilename : `${options.customFilename}.xlsx`)
      : `${safeStem || 'converted_tables'}_extracted.xlsx`;

    // Save File via Storage Engine
    const storageProvider = StorageFactory.getProvider();
    const storageResult = await storageProvider.saveFile(
      xlsxBuffer,
      xlsxFilename,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );

    // Create File Record in Database
    const fileRecord = await this.repository.createOutputFile({
      originalName: xlsxFilename,
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      size: xlsxBuffer.length,
      path: storageResult.path || storageResult.key,
      key: storageResult.key,
      sha256,
      storageProvider: storageResult.provider || 'local',
      userId: options.userId ? (options.userId as any) : undefined,
    });

    const fileIdStr = (fileRecord._id as any).toString();

    // Create ProcessingJob Record in Database
    const processingJob = await this.repository.createProcessingJob({
      jobId: crypto.randomUUID(),
      type: 'pdf-to-excel',
      status: 'completed',
      inputFileId: fileRecord._id,
      outputFileId: fileRecord._id,
      userId: options.userId ? (options.userId as any) : undefined,
      metadata: {
        inputFormat: 'pdf',
        outputFormat: 'xlsx',
        pagesProcessed: targetPages.length,
        sheetsGenerated: extractedPages.length,
        totalRowsExtracted,
        totalColumnsExtracted,
        totalCellsExtracted,
        numericCellsCount,
        dateCellsCount,
        currencyCellsCount,
        processingTimeMs: Date.now() - startTime,
      },
    });

    // Create History Record in Database
    await this.repository.createHistoryEntry({
      userId: options.userId ? (options.userId as any) : undefined,
      action: 'pdf-to-excel',
      fileId: fileRecord._id,
      jobId: processingJob._id,
      ipAddress: options.ipAddress,
      userAgent: options.browser || options.device,
      details: {
        originalFilename: inputFile.originalname,
        outputFilename: xlsxFilename,
        fileSize: xlsxBuffer.length,
        pagesProcessed: targetPages.length,
        sheetsGenerated: extractedPages.length,
        totalRowsExtracted,
      },
    });

    // Generate Secure Download Token & URL via Download Engine
    const downloadToken = this.downloadService.generateToken(fileIdStr, 3600);
    const downloadUrl = `/api/v1/download/token/${downloadToken}`;

    const workbookMetadata: GeneratedWorkbookMetadata = {
      filename: xlsxFilename,
      originalFilename: inputFile.originalname,
      fileSize: xlsxBuffer.length,
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      sha256,
      sheetsGenerated: extractedPages.length,
      totalRowsExtracted,
      totalColumnsExtracted,
      totalCellsExtracted,
      numericCellsCount,
      dateCellsCount,
      currencyCellsCount,
      textCellsCount,
      createdAt: new Date(),
    };

    const downloadInfo: DownloadInfo = {
      fileId: fileIdStr,
      filename: xlsxFilename,
      downloadUrl,
      downloadToken,
      expiresAt: new Date(Date.now() + 3600 * 1000),
    };

    return {
      jobId: (processingJob._id as any).toString(),
      totalPagesProcessed: targetPages.length,
      sheetsGenerated: extractedPages.length,
      totalRowsExtracted,
      metadata: workbookMetadata,
      download: downloadInfo,
      processingTimeMs: Date.now() - startTime,
    };
  }

  /**
   * Helper to parse requested page selection logic (entire, selected, range, mixed)
   */
  private resolveTargetPages(
    mode: PdfToExcelMode,
    totalPages: number,
    pagesParam?: string | number | (number | string)[],
    rangesParam?: string | PageRangeSpec | (string | PageRangeSpec)[]
  ): number[] {
    if (mode === 'entire') {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const rawList: number[] = [];

    if (mode === 'selected') {
      if (!pagesParam) throw new Error('Selected pages parameter "pages" is required.');
      rawList.push(...this.parsePageNumbers(pagesParam));
    } else if (mode === 'range') {
      if (!rangesParam && !pagesParam) throw new Error('Page range parameter "ranges" is required.');
      const ranges = this.parseRanges(rangesParam || (pagesParam as any));
      for (const r of ranges) {
        if (r.start > r.end) throw new Error(`Invalid range: start (${r.start}) is greater than end (${r.end}).`);
        for (let i = r.start; i <= r.end; i++) rawList.push(i);
      }
    } else if (mode === 'mixed') {
      if (pagesParam) rawList.push(...this.parsePageNumbers(pagesParam));
      if (rangesParam) {
        const ranges = this.parseRanges(rangesParam);
        for (const r of ranges) {
          if (r.start > r.end) throw new Error(`Invalid range: start (${r.start}) is greater than end (${r.end}).`);
          for (let i = r.start; i <= r.end; i++) rawList.push(i);
        }
      }
    }

    // Check for duplicates
    const seen = new Set<number>();
    const duplicates = new Set<number>();
    for (const p of rawList) {
      if (seen.has(p)) duplicates.add(p);
      seen.add(p);
    }

    if (duplicates.size > 0) {
      throw new Error(`Duplicate page numbers detected in selection: ${Array.from(duplicates).sort((a,b)=>a-b).join(', ')}.`);
    }

    return Array.from(seen).sort((a, b) => a - b);
  }

  private parsePageNumbers(param: string | number | (number | string)[]): number[] {
    if (typeof param === 'number') return [param];
    if (Array.isArray(param)) {
      return param.map((val) => parseInt(String(val).trim(), 10)).filter((n) => !isNaN(n));
    }
    const str = String(param).trim();
    if (!str) return [];
    return str
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        if (item.includes('-')) {
          const [s, e] = item.split('-').map((v) => parseInt(v.trim(), 10));
          if (!isNaN(s) && !isNaN(e) && s > e) {
            throw new Error(`Invalid range specifier "${item}": start is greater than end.`);
          }
        }
        return parseInt(item, 10);
      })
      .filter((n) => !isNaN(n));
  }

  private parseRanges(param: string | PageRangeSpec | (string | PageRangeSpec)[]): PageRangeSpec[] {
    if (!param) return [];
    if (typeof param === 'object' && !Array.isArray(param) && 'start' in param && 'end' in param) {
      return [param as PageRangeSpec];
    }
    if (Array.isArray(param)) {
      const res: PageRangeSpec[] = [];
      for (const item of param) {
        res.push(...this.parseRanges(item as any));
      }
      return res;
    }
    const str = String(param).trim();
    if (!str) return [];
    const parts = str.split(',').map((p) => p.trim()).filter(Boolean);
    const ranges: PageRangeSpec[] = [];
    for (const part of parts) {
      if (part.includes('-')) {
        const [s, e] = part.split('-').map((v) => parseInt(v.trim(), 10));
        if (isNaN(s) || isNaN(e)) throw new Error(`Invalid range format: "${part}".`);
        ranges.push({ start: s, end: e });
      } else {
        const n = parseInt(part, 10);
        if (isNaN(n)) throw new Error(`Invalid page number in range specifier: "${part}".`);
        ranges.push({ start: n, end: n });
      }
    }
    return ranges;
  }

  /**
   * Parse PDF text streams to detect tables, rows, columns, and data types
   */
  private extractTablesFromPdf(pdfBuffer: Buffer, targetPages: number[]): ExtractedPageData[] {
    const pagesData: ExtractedPageData[] = [];
    const pdfString = pdfBuffer.toString('binary');
    const pageObjects = pdfString.split(/\/Type\s*\/Page\b/g);

    for (let idx = 0; idx < targetPages.length; idx++) {
      const pageNum = targetPages[idx];
      const rawPageChunk = pageObjects[pageNum] || pageObjects[idx + 1] || pdfString;

      const extractedLines = this.parseRawPdfTextLines(rawPageChunk);
      const tables: ExtractedTable[] = [];

      let currentRows: ExtractedRow[] = [];
      let maxCols = 0;
      let tableIndex = 1;
      let rowIndexCounter = 1;

      for (const line of extractedLines) {
        if (!line.trim()) continue;

        // Column separation rule (tabs, pipes, or 2+ consecutive spaces)
        const rawTokens = line.split(/\t| \| |\s{2,}/).map((t) => t.trim()).filter(Boolean);

        if (rawTokens.length > 0) {
          const cells: ExtractedCell[] = [];
          for (let cIdx = 0; cIdx < rawTokens.length; cIdx++) {
            const rawVal = rawTokens[cIdx];
            const parsedCell = this.classifyCellValue(rawVal, cIdx + 1, rowIndexCounter);
            cells.push(parsedCell);
          }

          currentRows.push({
            rowIndex: rowIndexCounter++,
            cells,
          });
          maxCols = Math.max(maxCols, cells.length);
        }
      }

      if (currentRows.length > 0) {
        tables.push({
          tableIndex,
          pageNumber: pageNum,
          rows: currentRows,
          maxColumns: maxCols,
        });
      } else {
        // Fallback default sheet row for empty/scanned pages
        tables.push({
          tableIndex: 1,
          pageNumber: pageNum,
          rows: [
            {
              rowIndex: 1,
              cells: [
                {
                  value: `[Page ${pageNum} Data]`,
                  rawValue: `[Page ${pageNum} Data]`,
                  type: 'text',
                  columnIndex: 1,
                  rowIndex: 1,
                },
              ],
            },
          ],
          maxColumns: 1,
        });
      }

      const totalPageRows = tables.reduce((acc, t) => acc + t.rows.length, 0);

      pagesData.push({
        pageNumber: pageNum,
        tables,
        totalRows: totalPageRows,
        totalColumns: maxCols,
        rawText: extractedLines.join('\n'),
      });
    }

    return pagesData;
  }

  /**
   * Classify string tokens into structured data types (Numeric, Currency, Date, Text)
   */
  private classifyCellValue(val: string, columnIndex: number, rowIndex: number): ExtractedCell {
    const trimmed = val.trim();

    // 1. Currency Check (e.g. $1,250.00, €45.90, £100, ¥5000)
    const currencyRegex = /^[\$\€\£\¥\₹]\s*-?\d{1,3}(,\d{3})*(\.\d+)?$/;
    if (currencyRegex.test(trimmed)) {
      const cleanNum = parseFloat(trimmed.replace(/[\$\€\£\¥\₹,]/g, ''));
      return {
        value: isNaN(cleanNum) ? trimmed : cleanNum,
        rawValue: trimmed,
        type: 'currency',
        columnIndex,
        rowIndex,
      };
    }

    // 2. Pure Numeric / Decimal Check (e.g. 123.45, -500, 8,500.00)
    const numericRegex = /^-?\d{1,3}(,\d{3})*(\.\d+)?$/;
    if (numericRegex.test(trimmed)) {
      const cleanNum = parseFloat(trimmed.replace(/,/g, ''));
      return {
        value: isNaN(cleanNum) ? trimmed : cleanNum,
        rawValue: trimmed,
        type: 'numeric',
        columnIndex,
        rowIndex,
      };
    }

    // 3. Date Check (e.g. 2024-08-15, 08/15/2024, 15.08.2024)
    const dateRegex = /^(\d{4}[-/.]\d{1,2}[-/.]\d{1,2})|(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})$/;
    if (dateRegex.test(trimmed)) {
      return {
        value: trimmed,
        rawValue: trimmed,
        type: 'date',
        columnIndex,
        rowIndex,
      };
    }

    // 4. Text Fallback
    return {
      value: trimmed,
      rawValue: trimmed,
      type: 'text',
      columnIndex,
      rowIndex,
    };
  }

  /**
   * Extract text lines from raw PDF chunk
   */
  private parseRawPdfTextLines(rawChunk: string): string[] {
    const lines: string[] = [];

    // Extract text in parenthesis (Tj operator)
    const textMatches = rawChunk.match(/\(([^)]+)\)\s*Tj/g);
    if (textMatches) {
      for (const m of textMatches) {
        const inner = m.replace(/\)\s*Tj$/, '').replace(/^\(/, '');
        lines.push(this.decodePdfString(inner));
      }
    }

    // Extract array text (TJ operator)
    const arrayMatches = rawChunk.match(/\[\s*\(([^\]]+)\)\s*\]\s*TJ/g);
    if (arrayMatches) {
      for (const m of arrayMatches) {
        const strInArray = m.match(/\(([^)]+)\)/g);
        if (strInArray) {
          const combined = strInArray.map((s) => this.decodePdfString(s.slice(1, -1))).join(' ');
          lines.push(combined);
        }
      }
    }

    if (lines.length > 0) return lines;

    // Fallback: extract generic literal parenthesis strings
    const literalStrings = rawChunk.match(/\(([^)]+)\)/g);
    if (literalStrings) {
      const filtered = literalStrings
        .map((s) => s.slice(1, -1))
        .filter(
          (s) =>
            s.length > 1 &&
            !s.startsWith('/') &&
            !s.includes('Font') &&
            !s.includes('Type') &&
            !s.includes('Obj')
        )
        .map((s) => this.decodePdfString(s));

      if (filtered.length > 0) return filtered;
    }

    return [];
  }

  private decodePdfString(str: string): string {
    return str
      .replace(/\\\( /g, '(')
      .replace(/\\\)/g, ')')
      .replace(/\\\\/g, '\\')
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '\r')
      .replace(/\\t/g, '\t');
  }

  /**
   * Generate OpenXML SpreadsheetML (.xlsx) Buffer containing extracted worksheets
   */
  private generateXlsxWorkbook(pages: ExtractedPageData[], originalTitle: string): Buffer {
    const zipFiles: ZipFileEntry[] = [];

    // 1. [Content_Types].xml
    let contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
`;

    for (let i = 0; i < pages.length; i++) {
      contentTypesXml += `  <Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>\n`;
    }
    contentTypesXml += `</Types>`;
    zipFiles.push({ path: '[Content_Types].xml', content: Buffer.from(contentTypesXml, 'utf8') });

    // 2. _rels/.rels
    const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;
    zipFiles.push({ path: '_rels/.rels', content: Buffer.from(rootRelsXml, 'utf8') });

    // 3. xl/_rels/workbook.xml.rels
    let wbRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
`;
    for (let i = 0; i < pages.length; i++) {
      wbRelsXml += `  <Relationship Id="rIdSheet${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>\n`;
    }
    wbRelsXml += `</Relationships>`;
    zipFiles.push({ path: 'xl/_rels/workbook.xml.rels', content: Buffer.from(wbRelsXml, 'utf8') });

    // 4. xl/styles.xml
    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>
  <fills count="2"><fill><patternFill fillType="none"/></fill><fill><patternFill fillType="gray125"/></fill></fills>
  <borders count="1"><border><left/><right/><top/><bottom/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs>
</styleSheet>`;
    zipFiles.push({ path: 'xl/styles.xml', content: Buffer.from(stylesXml, 'utf8') });

    // 5. xl/workbook.xml
    let workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
`;
    for (let i = 0; i < pages.length; i++) {
      workbookXml += `    <sheet name="Page ${pages[i].pageNumber}" sheetId="${i + 1}" r:id="rIdSheet${i + 1}"/>\n`;
    }
    workbookXml += `  </sheets>\n</workbook>`;
    zipFiles.push({ path: 'xl/workbook.xml', content: Buffer.from(workbookXml, 'utf8') });

    // 6. xl/worksheets/sheetX.xml
    for (let pIdx = 0; pIdx < pages.length; pIdx++) {
      const pageData = pages[pIdx];
      let sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>
`;

      let currentXmlRow = 1;
      for (const table of pageData.tables) {
        for (const row of table.rows) {
          sheetXml += `    <row r="${currentXmlRow}">\n`;
          for (const cell of row.cells) {
            const colLetter = this.colToLetter(cell.columnIndex);
            const cellRef = `${colLetter}${currentXmlRow}`;

            if (cell.type === 'numeric' && typeof cell.value === 'number') {
              sheetXml += `      <c r="${cellRef}"><v>${cell.value}</v></c>\n`;
            } else if (cell.type === 'currency' && typeof cell.value === 'number') {
              sheetXml += `      <c r="${cellRef}"><v>${cell.value}</v></c>\n`;
            } else {
              const safeText = this.escapeXml(String(cell.value));
              sheetXml += `      <c r="${cellRef}" t="inlineStr"><is><t>${safeText}</t></is></c>\n`;
            }
          }
          sheetXml += `    </row>\n`;
          currentXmlRow++;
        }
      }

      sheetXml += `  </sheetData>\n</worksheet>`;
      zipFiles.push({ path: `xl/worksheets/sheet${pIdx + 1}.xml`, content: Buffer.from(sheetXml, 'utf8') });
    }

    return this.createZipPackage(zipFiles);
  }

  /**
   * Convert 1-based column index to Excel column letter (1 -> A, 2 -> B, 27 -> AA)
   */
  private colToLetter(colIndex: number): string {
    let temp = colIndex;
    let letter = '';
    while (temp > 0) {
      const rem = (temp - 1) % 26;
      letter = String.fromCharCode(65 + rem) + letter;
      temp = Math.floor((temp - rem) / 26);
    }
    return letter || 'A';
  }

  /**
   * Create ZIP package buffer from entries using PKZip format
   */
  private createZipPackage(entries: ZipFileEntry[]): Buffer {
    const localHeaders: Buffer[] = [];
    const centralDirectory: Buffer[] = [];
    let offset = 0;

    for (const entry of entries) {
      const fileNameBuffer = Buffer.from(entry.path, 'utf8');
      const compressedData = zlib.deflateRawSync(entry.content);
      const crc32Val = this.calculateCrc32(entry.content);

      // Local Header (30 bytes + filename + data)
      const lh = Buffer.alloc(30 + fileNameBuffer.length);
      lh.writeUInt32LE(0x04034b50, 0); // Local header signature
      lh.writeUInt16LE(20, 4); // Version needed
      lh.writeUInt16LE(0, 6); // General purpose bit flag
      lh.writeUInt16LE(8, 8); // Compression method (8 = Deflate)
      lh.writeUInt16LE(0, 10); // Last mod time
      lh.writeUInt16LE(0, 12); // Last mod date
      lh.writeUInt32LE(crc32Val, 14); // CRC-32
      lh.writeUInt32LE(compressedData.length, 18); // Compressed size
      lh.writeUInt32LE(entry.content.length, 22); // Uncompressed size
      lh.writeUInt16LE(fileNameBuffer.length, 26); // Filename length
      lh.writeUInt16LE(0, 28); // Extra field length
      fileNameBuffer.copy(lh, 30);

      localHeaders.push(lh);
      localHeaders.push(compressedData);

      // Central Directory Header (46 bytes + filename)
      const cd = Buffer.alloc(46 + fileNameBuffer.length);
      cd.writeUInt32LE(0x02014b50, 0); // Central directory signature
      cd.writeUInt16LE(20, 4); // Version made by
      cd.writeUInt16LE(20, 6); // Version needed
      cd.writeUInt16LE(0, 8); // General purpose flag
      cd.writeUInt16LE(8, 10); // Compression method
      cd.writeUInt16LE(0, 12); // Last mod time
      cd.writeUInt16LE(0, 14); // Last mod date
      cd.writeUInt32LE(crc32Val, 16); // CRC-32
      cd.writeUInt32LE(compressedData.length, 20); // Compressed size
      cd.writeUInt32LE(entry.content.length, 24); // Uncompressed size
      cd.writeUInt16LE(fileNameBuffer.length, 28); // Filename length
      cd.writeUInt16LE(0, 30); // Extra field length
      cd.writeUInt16LE(0, 32); // File comment length
      cd.writeUInt16LE(0, 34); // Disk number start
      cd.writeUInt16LE(0, 36); // Internal file attributes
      cd.writeUInt32LE(0, 38); // External file attributes
      cd.writeUInt32LE(offset, 42); // Relative offset of local header
      fileNameBuffer.copy(cd, 46);

      centralDirectory.push(cd);
      offset += lh.length + compressedData.length;
    }

    const cdBuffer = Buffer.concat(centralDirectory);
    const cdOffset = offset;
    const cdSize = cdBuffer.length;

    // End of Central Directory Record (22 bytes)
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0); // EOCD signature
    eocd.writeUInt16LE(0, 4); // Number of disk
    eocd.writeUInt16LE(0, 6); // Disk where CD starts
    eocd.writeUInt16LE(entries.length, 8); // Number of CD records on disk
    eocd.writeUInt16LE(entries.length, 10); // Total number of CD records
    eocd.writeUInt32LE(cdSize, 12); // Size of central directory
    eocd.writeUInt32LE(cdOffset, 16); // Offset of start of CD
    eocd.writeUInt16LE(0, 20); // Comment length

    return Buffer.concat([...localHeaders, cdBuffer, eocd]);
  }

  /**
   * Fast CRC32 calculation for ZIP entry integrity
   */
  private calculateCrc32(buf: Buffer): number {
    let crc = -1;
    for (let i = 0; i < buf.length; i++) {
      const byte = buf[i];
      crc = (crc >>> 8) ^ CRC32_TABLE[(crc ^ byte) & 0xff];
    }
    return (crc ^ -1) >>> 0;
  }

  private escapeXml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}

// Pre-computed CRC-32 Lookup Table
const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC32_TABLE[i] = c;
}

export const pdfToExcelService = PdfToExcelService.getInstance();
