/**
 * Admin Foundation - Utility Functions
 * Reusable helper functions for pagination calculations, filter query building,
 * sorting option normalizations, value sanitizations, and export generators (CSV, Excel, PDF, JSON).
 * Phase 9.1 — Admin Foundation
 */

import { EXPORT_DEFAULTS, EXPORT_MIME_TYPES, PAGINATION_DEFAULTS, RESTRICTED_FILTER_FIELDS, SORT_DEFAULTS } from './admin.constants.js';
import type {
  ExportColumn,
  ExportFormat,
  ExportOptions,
  ExportResult,
  FilterCondition,
  FilterGroup,
  FilterRule,
  PaginationMeta,
  PaginationParams,
  SortOptions,
  SortRule,
} from './admin.types.js';

// ==========================================
// Pagination Utilities
// ==========================================

export function calculatePaginationMeta(
  totalItems: number,
  pageInput?: number,
  limitInput?: number
): PaginationMeta {
  const page = Math.max(
    PAGINATION_DEFAULTS.MIN_PAGE,
    Math.floor(Number(pageInput) || PAGINATION_DEFAULTS.DEFAULT_PAGE)
  );

  const rawLimit = Math.floor(Number(limitInput) || PAGINATION_DEFAULTS.DEFAULT_LIMIT);
  const limit = Math.min(
    PAGINATION_DEFAULTS.MAX_LIMIT,
    Math.max(PAGINATION_DEFAULTS.MIN_LIMIT, rawLimit)
  );

  const totalPages = totalItems > 0 ? Math.ceil(totalItems / limit) : 0;
  const skip = (page - 1) * limit;

  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1 && totalPages > 0,
    skip,
    take: limit,
  };
}

export function sanitizePaginationParams(params: PaginationParams): { page: number; limit: number } {
  const page = Math.max(
    PAGINATION_DEFAULTS.MIN_PAGE,
    Math.floor(Number(params.page) || PAGINATION_DEFAULTS.DEFAULT_PAGE)
  );
  const limit = Math.min(
    PAGINATION_DEFAULTS.MAX_LIMIT,
    Math.max(PAGINATION_DEFAULTS.MIN_LIMIT, Math.floor(Number(params.limit) || PAGINATION_DEFAULTS.DEFAULT_LIMIT))
  );
  return { page, limit };
}

// ==========================================
// Filter Utilities
// ==========================================

export function isRestrictedFilterField(field: string): boolean {
  if (!field || typeof field !== 'string') return true;
  const normalized = field.trim().toLowerCase();
  return RESTRICTED_FILTER_FIELDS.some(
    (restricted) => normalized === restricted.toLowerCase() || normalized.includes(restricted.toLowerCase())
  );
}

export function sanitizeFilterValue(val: unknown): unknown {
  if (val === null || val === undefined) return null;
  if (typeof val === 'string') {
    return val.trim();
  }
  if (typeof val === 'number' || typeof val === 'boolean') {
    return val;
  }
  if (Array.isArray(val)) {
    return val.map((v) => sanitizeFilterValue(v));
  }
  if (typeof val === 'object') {
    // Avoid Prototype pollution
    const cleanObj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (!isRestrictedFilterField(k)) {
        cleanObj[k] = sanitizeFilterValue(v);
      }
    }
    return cleanObj;
  }
  return String(val);
}

export function buildFilterPredicate(rules: FilterRule[]): FilterCondition {
  const sanitizedRules = rules
    .filter((r) => !isRestrictedFilterField(r.field))
    .map((r) => ({
      field: r.field.trim(),
      operator: r.operator,
      value: sanitizeFilterValue(r.value),
    }));

  return {
    logic: 'AND',
    rules: sanitizedRules,
  };
}

// ==========================================
// Sorting Utilities
// ==========================================

export function parseSortString(sortInput: string): SortOptions {
  if (!sortInput || typeof sortInput !== 'string') {
    return { rules: [] };
  }

  const parts = sortInput.split(',').map((s) => s.trim()).filter(Boolean);
  const rules: SortRule[] = [];

  for (const part of parts) {
    if (part.startsWith('-')) {
      const field = part.slice(1).trim();
      if (field && !isRestrictedFilterField(field)) {
        rules.push({ field, order: 'desc' });
      }
    } else if (part.includes(':')) {
      const [field, orderStr] = part.split(':').map((s) => s.trim());
      if (field && !isRestrictedFilterField(field)) {
        const order = orderStr.toLowerCase() === 'desc' ? 'desc' : 'asc';
        rules.push({ field, order });
      }
    } else {
      const field = part.trim();
      if (field && !isRestrictedFilterField(field)) {
        rules.push({ field, order: SORT_DEFAULTS.DEFAULT_ORDER });
      }
    }
  }

  return { rules };
}

export function normalizeSortOptions(sortInput: SortOptions | string): SortOptions {
  if (typeof sortInput === 'string') {
    return parseSortString(sortInput);
  }
  if (!sortInput || !Array.isArray(sortInput.rules)) {
    return { rules: [] };
  }
  const validRules = sortInput.rules
    .filter((r) => r.field && !isRestrictedFilterField(r.field))
    .map((r) => ({
      field: r.field.trim(),
      order: r.order === 'desc' ? ('desc' as const) : ('asc' as const),
    }));
  return { rules: validRules };
}

// ==========================================
// Export Utilities (CSV, Excel, PDF, JSON)
// ==========================================

export function formatExportCSV<T extends Record<string, unknown>>(
  data: T[],
  columns: ExportColumn[],
  options?: ExportOptions
): string {
  const delimiter = ',';
  const headers = columns.map((col) => `"${col.header.replace(/"/g, '""')}"`).join(delimiter);
  const lines: string[] = [];

  if (options?.title) {
    lines.push(`"# ${options.title.replace(/"/g, '""')}"`);
  }
  if (options?.subtitle) {
    lines.push(`"# ${options.subtitle.replace(/"/g, '""')}"`);
  }
  if (options?.includeTimestamp) {
    lines.push(`"# Generated at: ${new Date().toISOString()}"`);
  }
  if (lines.length > 0) {
    lines.push(''); // blank line separator
  }

  lines.push(headers);

  const limit = Math.min(data.length, options?.maxRows || EXPORT_DEFAULTS.MAX_LIMIT);

  for (let i = 0; i < limit; i++) {
    const row = data[i];
    const rowValues = columns.map((col) => {
      let rawVal = row[col.key];
      if (col.formatter) {
        rawVal = col.formatter(rawVal, row);
      }
      const strVal = rawVal === null || rawVal === undefined ? '' : String(rawVal);
      const escaped = strVal.replace(/"/g, '""');
      return `"${escaped}"`;
    });
    lines.push(rowValues.join(delimiter));
  }

  return lines.join('\n');
}

export function formatExportJSON<T extends Record<string, unknown>>(
  data: T[],
  columns: ExportColumn[],
  options?: ExportOptions
): string {
  const limit = Math.min(data.length, options?.maxRows || EXPORT_DEFAULTS.MAX_LIMIT);
  const formattedData = data.slice(0, limit).map((row) => {
    const obj: Record<string, unknown> = {};
    for (const col of columns) {
      let rawVal = row[col.key];
      if (col.formatter) {
        rawVal = col.formatter(rawVal, row);
      }
      obj[col.header] = rawVal;
    }
    return obj;
  });

  return JSON.stringify(
    {
      title: options?.title || 'Admin Export Data',
      subtitle: options?.subtitle,
      generatedAt: new Date().toISOString(),
      rowCount: formattedData.length,
      columns: columns.map((c) => ({ key: c.key, header: c.header })),
      data: formattedData,
    },
    null,
    2
  );
}

export function formatExportExcelXML<T extends Record<string, unknown>>(
  data: T[],
  columns: ExportColumn[],
  options?: ExportOptions
): string {
  // Generates SpreadsheetML XML format for Excel compatibility
  const limit = Math.min(data.length, options?.maxRows || EXPORT_DEFAULTS.MAX_LIMIT);
  const title = options?.title || 'Export Data';

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
  xml += `<?mso-application progid="Excel.Sheet"?>\n`;
  xml += `<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"\n`;
  xml += ` xmlns:o="urn:schemas-microsoft-com:office:office"\n`;
  xml += ` xmlns:x="urn:schemas-microsoft-com:office:excel"\n`;
  xml += ` xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">\n`;
  xml += `<Worksheet ss:Name="${escapeXML(title)}">\n`;
  xml += `<Table>\n`;

  // Header Row
  xml += `<Row>\n`;
  for (const col of columns) {
    xml += `<Cell><Data ss:Type="String">${escapeXML(col.header)}</Data></Cell>\n`;
  }
  xml += `</Row>\n`;

  // Data Rows
  for (let i = 0; i < limit; i++) {
    const row = data[i];
    xml += `<Row>\n`;
    for (const col of columns) {
      let rawVal = row[col.key];
      if (col.formatter) {
        rawVal = col.formatter(rawVal, row);
      }
      const strVal = rawVal === null || rawVal === undefined ? '' : String(rawVal);
      const isNum = typeof rawVal === 'number' && !isNaN(rawVal);
      const type = isNum ? 'Number' : 'String';
      xml += `<Cell><Data ss:Type="${type}">${escapeXML(strVal)}</Data></Cell>\n`;
    }
    xml += `</Row>\n`;
  }

  xml += `</Table>\n`;
  xml += `</Worksheet>\n`;
  xml += `</Workbook>`;

  return xml;
}

export function formatExportPDFText<T extends Record<string, unknown>>(
  data: T[],
  columns: ExportColumn[],
  options?: ExportOptions
): string {
  // Generates a structured PDF-ready layout text representation
  const limit = Math.min(data.length, options?.maxRows || EXPORT_DEFAULTS.MAX_LIMIT);
  const title = options?.title || 'ADMIN REPORT';
  const timestamp = new Date().toISOString();

  let pdfText = `==========================================================\n`;
  pdfText += `${title.toUpperCase()}\n`;
  if (options?.subtitle) {
    pdfText += `${options.subtitle}\n`;
  }
  pdfText += `Generated At: ${timestamp}\n`;
  pdfText += `Total Records: ${limit}\n`;
  pdfText += `==========================================================\n\n`;

  // Table Headers
  const headerLine = columns.map((c) => c.header.padEnd(c.width || 20)).join(' | ');
  pdfText += `${headerLine}\n`;
  pdfText += `${'-'.repeat(headerLine.length)}\n`;

  // Data Rows
  for (let i = 0; i < limit; i++) {
    const row = data[i];
    const rowLine = columns
      .map((col) => {
        let rawVal = row[col.key];
        if (col.formatter) {
          rawVal = col.formatter(rawVal, row);
        }
        const strVal = rawVal === null || rawVal === undefined ? '' : String(rawVal);
        return strVal.slice(0, col.width || 20).padEnd(col.width || 20);
      })
      .join(' | ');
    pdfText += `${rowLine}\n`;
  }

  pdfText += `\n==========================================================\n`;
  pdfText += `End of Document\n`;
  return pdfText;
}

function escapeXML(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildExportResult<T extends Record<string, unknown>>(
  format: ExportFormat,
  data: T[],
  columns: ExportColumn[],
  options?: ExportOptions
): ExportResult {
  const mimeType = EXPORT_MIME_TYPES[format] || 'application/octet-stream';
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const baseName = options?.title ? options.title.toLowerCase().replace(/[^a-z0-0]/g, '_') : 'admin_export';
  const ext = format === 'excel' ? 'xml' : format;
  const fileName = `${baseName}_${timestamp}.${ext}`;
  const rowCount = Math.min(data.length, options?.maxRows || EXPORT_DEFAULTS.MAX_LIMIT);

  let content: string | Buffer;

  switch (format) {
    case 'csv':
      content = formatExportCSV(data, columns, options);
      break;
    case 'json':
      content = formatExportJSON(data, columns, options);
      break;
    case 'excel':
      content = formatExportExcelXML(data, columns, options);
      break;
    case 'pdf':
      content = formatExportPDFText(data, columns, options);
      break;
    default:
      content = formatExportCSV(data, columns, options);
      break;
  }

  return {
    format,
    fileName,
    mimeType,
    buffer: Buffer.from(content, 'utf-8'),
    rowCount,
    generatedAt: new Date(),
  };
}
