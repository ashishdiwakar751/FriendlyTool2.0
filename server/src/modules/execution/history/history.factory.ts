/**
 * History Engine - Factory & Export Formatters
 * Factory Pattern implementation for Export formatting, query filter construction, and pagination.
 */

import {
  IHistoryExportFormatter,
} from './history.interface.js';
import {
  ExportFormat,
  ExportOptions,
  HistoryQueryFilter,
  PaginatedResult,
  HistoryError,
  HistoryErrorCode,
  SortOrder,
} from './history.types.js';

export class CSVExportFormatter implements IHistoryExportFormatter {
  public readonly format = ExportFormat.CSV;

  public formatData(
    data: Record<string, unknown>[],
    options?: ExportOptions,
  ): string {
    if (!data || data.length === 0) {
      return '';
    }

    const fields = options?.fields || Object.keys(data[0]);
    const headerRow = fields.join(',');

    const rows = data.map((row) => {
      return fields
        .map((field) => {
          const val = row[field];
          if (val === null || val === undefined) return '""';
          const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
          // Escape double quotes for CSV format
          return `"${str.replace(/"/g, '""')}"`;
        })
        .join(',');
    });

    return [headerRow, ...rows].join('\n');
  }
}

export class JSONExportFormatter implements IHistoryExportFormatter {
  public readonly format = ExportFormat.JSON;

  public formatData(
    data: Record<string, unknown>[],
    options?: ExportOptions,
  ): string {
    const fields = options?.fields;
    if (!fields || fields.length === 0) {
      return JSON.stringify(data, null, 2);
    }

    const filtered = data.map((item) => {
      const result: Record<string, unknown> = {};
      for (const field of fields) {
        if (field in item) {
          result[field] = item[field];
        }
      }
      return result;
    });

    return JSON.stringify(filtered, null, 2);
  }
}

export class PDFExportFormatter implements IHistoryExportFormatter {
  public readonly format = ExportFormat.PDF;

  public formatData(
    data: Record<string, unknown>[],
    options?: ExportOptions,
  ): Buffer {
    // Standard PDF text layout stream stub ready for PDFKit / Puppeteer adapter integration
    const title = options?.title || 'Execution History Audit Report';
    const content = `${title}\nGenerated: ${new Date().toISOString()}\nTotal Records: ${data.length}\n\n` +
      data.map((item, index) => `${index + 1}. ${JSON.stringify(item)}`).join('\n');

    return Buffer.from(content, 'utf-8');
  }
}

export class HistoryFactory {
  /**
   * Create an export formatter instance based on format
   */
  public static createExportFormatter(
    format: ExportFormat,
  ): IHistoryExportFormatter {
    switch (format) {
      case ExportFormat.CSV:
        return new CSVExportFormatter();
      case ExportFormat.JSON:
        return new JSONExportFormatter();
      case ExportFormat.PDF:
        return new PDFExportFormatter();
      default:
        throw new HistoryError(
          `Unsupported export format: ${format}`,
          HistoryErrorCode.EXPORT_FAILED,
        );
    }
  }

  /**
   * Build standardized PaginatedResult object
   */
  public static buildPaginatedResult<T>(
    data: T[],
    total: number,
    page: number,
    limit: number,
  ): PaginatedResult<T> {
    const totalPages = Math.ceil(total / Math.max(1, limit)) || 1;
    return {
      data,
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    };
  }

  /**
   * Convert HistoryQueryFilter to Mongoose query filter object
   */
  public static buildMongooseQuery(
    filter?: HistoryQueryFilter,
  ): Record<string, unknown> {
    const query: Record<string, unknown> = { isDeleted: false };

    if (!filter) return query;

    if (filter.userId) {
      query.userId = filter.userId;
    }

    if (filter.toolId) {
      query.toolId = filter.toolId;
    }

    if (filter.toolName) {
      query.toolName = { $regex: filter.toolName, $options: 'i' };
    }

    if (filter.status) {
      query.status = filter.status;
    }

    if (filter.ipAddress) {
      query.ipAddress = filter.ipAddress;
    }

    if (filter.startDate || filter.endDate) {
      query.createdAt = {};
      if (filter.startDate) {
        (query.createdAt as Record<string, unknown>).$gte = filter.startDate;
      }
      if (filter.endDate) {
        (query.createdAt as Record<string, unknown>).$lte = filter.endDate;
      }
    }

    if (filter.searchTerm) {
      query.$or = [
        { toolName: { $regex: filter.searchTerm, $options: 'i' } },
        { status: { $regex: filter.searchTerm, $options: 'i' } },
        { ipAddress: { $regex: filter.searchTerm, $options: 'i' } },
      ];
    }

    return query;
  }

  /**
   * Convert SortOptions to Mongoose sort object
   */
  public static buildMongooseSort(
    sortBy: string = 'createdAt',
    sortOrder: SortOrder = SortOrder.DESC,
  ): Record<string, 1 | -1> {
    return { [sortBy]: sortOrder === SortOrder.ASC ? 1 : -1 };
  }
}
