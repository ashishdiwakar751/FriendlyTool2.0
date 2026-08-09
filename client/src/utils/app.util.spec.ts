import { describe, it, expect, vi } from 'vitest';
import {
  buildQueryParams,
  formatPagination,
  formatSort,
  parseJwt,
  hasPermission,
  hasRole,
  safeJsonParse,
  safeJsonStringify,
  generateId,
  delay,
  sanitizeFilename,
  formatBytes,
} from './app.util.js';
import type { Permission } from '../types/app.types.js';

describe('App Utilities', () => {
  describe('buildQueryParams', () => {
    it('returns empty string for empty object or undefined', () => {
      expect(buildQueryParams()).toBe('');
      expect(buildQueryParams({})).toBe('');
    });

    it('builds query params correctly', () => {
      const result = buildQueryParams({
        page: 1,
        limit: 10,
        search: 'test',
        empty: '',
        undef: undefined,
        arr: ['a', 'b'],
        obj: { x: 1 }
      });
      expect(result).toBe('?page=1&limit=10&search=test&arr=a&arr=b&obj=%7B%22x%22%3A1%7D');
    });
  });

  describe('formatPagination', () => {
    it('formats pagination correctly', () => {
      const result = formatPagination(2, 10, 25);
      expect(result).toEqual({
        page: 2,
        limit: 10,
        total: 25,
        totalPages: 3,
        hasNextPage: true,
        hasPrevPage: true,
      });
    });

    it('handles zero or negative safely', () => {
      const result = formatPagination(0, 0, 0);
      expect(result).toEqual({
        page: 1,
        limit: 1,
        total: 0,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      });
    });
  });

  describe('formatSort', () => {
    it('formats sort correctly', () => {
      expect(formatSort('name', 'asc')).toBe('name');
      expect(formatSort('name', 'desc')).toBe('-name');
      expect(formatSort('')).toBe('');
    });
  });

  describe('parseJwt', () => {
    it('parses valid JWT safely', () => {
      const payload = { userId: 1 };
      const base64 = btoa(JSON.stringify(payload));
      const token = `header.${base64}.signature`;
      expect(parseJwt(token)).toEqual(payload);
    });

    it('returns null for invalid JWT', () => {
      expect(parseJwt('invalid.token')).toBeNull();
      expect(parseJwt('')).toBeNull();
    });
  });

  describe('hasPermission', () => {
    it('returns true if no required permissions', () => {
      expect(hasPermission(['read'], undefined as any)).toBe(true);
    });

    it('returns true if user has wildcard', () => {
      expect(hasPermission(['*'] as Permission[], 'read' as Permission)).toBe(true);
      expect(hasPermission(['admin:*'] as Permission[], 'read' as Permission)).toBe(true);
    });

    it('checks permissions correctly', () => {
      expect(hasPermission(['read', 'write'] as Permission[], 'read' as Permission)).toBe(true);
      expect(hasPermission(['read'] as Permission[], ['read', 'write'] as Permission[])).toBe(false);
    });
  });

  describe('hasRole', () => {
    it('returns true for superadmin', () => {
      expect(hasRole('superadmin', 'user')).toBe(true);
    });

    it('returns correct evaluation for others', () => {
      expect(hasRole('admin', ['admin', 'user'])).toBe(true);
      expect(hasRole('user', 'admin')).toBe(false);
    });
  });

  describe('safeJson', () => {
    it('parses and stringifies safely', () => {
      expect(safeJsonParse('{"a":1}', {})).toEqual({ a: 1 });
      expect(safeJsonParse('invalid', { fallback: true })).toEqual({ fallback: true });

      const obj = { x: 1 };
      expect(safeJsonStringify(obj)).toBe('{"x":1}');
      
      const circular: any = {};
      circular.a = circular;
      expect(safeJsonStringify(circular)).toBe('');
    });
  });

  describe('generateId', () => {
    it('generates unique id with prefix', () => {
      const id1 = generateId('test');
      const id2 = generateId('test');
      expect(id1).toContain('test_');
      expect(id1).not.toBe(id2);
    });
  });

  describe('delay', () => {
    it('delays execution', async () => {
      vi.useFakeTimers();
      const promise = delay(100);
      vi.advanceTimersByTime(100);
      await expect(promise).resolves.toBeUndefined();
      vi.useRealTimers();
    });
  });

  describe('sanitizeFilename', () => {
    it('sanitizes unsafe characters', () => {
      expect(sanitizeFilename('a/b\\c?d%e*f:g|h"i<j>k')).toBe('a_b_c_d_e_f_g_h_i_j_k');
      expect(sanitizeFilename('')).toBe('file');
    });
  });

  describe('formatBytes', () => {
    it('formats bytes correctly', () => {
      expect(formatBytes(0)).toBe('0 Bytes');
      expect(formatBytes(1024)).toBe('1 KB');
      expect(formatBytes(1048576)).toBe('1 MB');
    });
  });
});
