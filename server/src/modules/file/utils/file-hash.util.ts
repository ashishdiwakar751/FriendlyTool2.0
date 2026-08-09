import { createHash } from 'crypto';
import fs from 'fs';

/**
 * Calculates SHA-256 hash string for an in-memory Buffer.
 */
export function calculateBufferHash(buffer: Buffer): string {
  return createHash('sha256').update(buffer).digest('hex');
}

/**
 * Calculates SHA-256 hash string asynchronously for a file on disk using streams.
 */
export function calculateFileHash(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256');
    const stream = fs.createReadStream(filePath);

    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', (err) => reject(err));
  });
}

/**
 * Compares two SHA-256 cryptographic hashes for duplicate file detection.
 */
export function areFilesDuplicate(hashA: string, hashB: string): boolean {
  if (!hashA || !hashB) return false;
  return hashA.trim().toLowerCase() === hashB.trim().toLowerCase();
}
